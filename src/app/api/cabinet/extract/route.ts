import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { extractText } from "unpdf";
import mammoth from "mammoth";
import { MAX_STORED_DOC_CHARS } from "@/lib/cabinet-context";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const TEXT_EXT_RE =
  /\.(md|markdown|txt|json|csv|tsv|xml|yaml|yml|ts|tsx|js|jsx|py|html|css|log|sql)$/i;

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function POST(request: Request) {
  const startedAt = performance.now();
  let formatTag = "unknown";

  try {
    const formData = await request.formData();
    const entry = formData.get("file");

    if (!entry || !(entry instanceof File)) {
      metric("agents_house.cabinet.extracted", 1, { format: "none", outcome: "validation_error" });
      return NextResponse.json(
        { ok: false, error: "Nenhum arquivo foi enviado para extração." },
        { status: 400 }
      );
    }

    if (entry.size === 0) {
      metric("agents_house.cabinet.extracted", 1, { format: "empty", outcome: "validation_error" });
      return NextResponse.json(
        { ok: false, error: `O arquivo "${entry.name}" está vazio.` },
        { status: 400 }
      );
    }

    if (entry.size > MAX_UPLOAD_BYTES) {
      metric("agents_house.cabinet.extracted", 1, { format: "oversize", outcome: "validation_error" });
      return NextResponse.json(
        {
          ok: false,
          error: `O arquivo "${entry.name}" ultrapassa o limite de 10 MB por upload.`,
        },
        { status: 413 }
      );
    }

    const name = entry.name.slice(0, 160);
    const lowerName = name.toLowerCase();
    const mime = (entry.type || "").toLowerCase();
    const arrayBuffer = await entry.arrayBuffer();

    let rawText = "";
    let pages: number | null = null;
    let resolvedMime = entry.type || "text/plain";

    if (lowerName.endsWith(".pdf") || mime === "application/pdf") {
      formatTag = "pdf";
      resolvedMime = "application/pdf";
      const pdfData = await extractText(new Uint8Array(arrayBuffer), {
        mergePages: true,
      });
      pages = typeof pdfData.totalPages === "number" ? pdfData.totalPages : null;
      rawText =
        typeof pdfData.text === "string"
          ? pdfData.text
          : Array.isArray(pdfData.text)
            ? (pdfData.text as string[]).join("\n\n")
            : "";
    } else if (
      lowerName.endsWith(".docx") ||
      mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      formatTag = "docx";
      resolvedMime =
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      const docxResult = await mammoth.extractRawText({
        buffer: Buffer.from(arrayBuffer),
      });
      rawText = docxResult.value || "";
    } else if (
      mime.startsWith("text/") ||
      mime === "application/json" ||
      TEXT_EXT_RE.test(lowerName)
    ) {
      formatTag = "text";
      resolvedMime = entry.type || "text/plain";
      rawText = new TextDecoder("utf-8", { fatal: false }).decode(arrayBuffer);
    } else {
      formatTag = "unsupported";
      metric("agents_house.cabinet.extracted", 1, {
        format: "unsupported",
        outcome: "unsupported_format",
      });
      return NextResponse.json(
        {
          ok: false,
          error: `Formato não suportado (${name}). Envie arquivos PDF, DOCX ou texto (.md, .txt, .json, .csv) ou salve o link do Google Drive.`,
        },
        { status: 400 }
      );
    }

    const cleaned = normalizeExtractedText(rawText);
    if (!cleaned) {
      metric("agents_house.cabinet.extracted", 1, {
        format: formatTag,
        outcome: "empty_text",
      });
      return NextResponse.json(
        {
          ok: false,
          error:
            formatTag === "pdf"
              ? `Não foi encontrado texto selecionável em "${name}" (PDF escaneado como imagem). Converta com OCR ou envie um arquivo textual.`
              : `Não foi possível extrair texto útil de "${name}".`,
        },
        { status: 422 }
      );
    }

    const truncated = cleaned.length > MAX_STORED_DOC_CHARS;
    const content = truncated ? cleaned.slice(0, MAX_STORED_DOC_CHARS) : cleaned;
    const durationMs = Math.round(performance.now() - startedAt);

    metric("agents_house.cabinet.extracted", 1, {
      format: formatTag,
      outcome: "success",
    });
    metric("agents_house.cabinet.extract_duration_ms", durationMs, {
      format: formatTag,
    });

    return NextResponse.json({
      ok: true,
      name,
      format: formatTag,
      mimeType: resolvedMime,
      pages,
      originalChars: cleaned.length,
      extractedChars: content.length,
      truncated,
      content,
    });
  } catch (err) {
    const durationMs = Math.round(performance.now() - startedAt);
    metric("agents_house.cabinet.extracted", 1, {
      format: formatTag,
      outcome: "error",
    });
    metric("agents_house.cabinet.extract_duration_ms", durationMs, {
      format: formatTag,
    });
    const message =
      err instanceof Error ? err.message : "Erro inesperado ao extrair texto do arquivo.";
    return NextResponse.json(
      { ok: false, error: `Falha ao extrair documento: ${message}` },
      { status: 500 }
    );
  }
}