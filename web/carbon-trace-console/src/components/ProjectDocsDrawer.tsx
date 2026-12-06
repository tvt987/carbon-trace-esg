import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import overviewDocRaw from "../../docs/01-project-overview.md?raw";
import userGuideDocRaw from "../../docs/02-user-guide.md?raw";
import techArchDocRaw from "../../docs/03-tech-architecture.md?raw";
import skillsDocRaw from "../../docs/04-engineering-skills.md?raw";
import type { Locale } from "../i18n/translations";
import "../styles/projectDocs.css";

export interface ProjectDocEntry {
  readonly id: string;
  readonly fileName: string;
  readonly tabLabelVi: string;
  readonly tabLabelEn: string;
  readonly content: string;
}

export const PROJECT_DOCS: readonly ProjectDocEntry[] = [
  {
    id: "overview",
    fileName: "01-project-overview.md",
    tabLabelVi: "01 Tổng Quan",
    tabLabelEn: "01 Overview",
    content: overviewDocRaw
  },
  {
    id: "user-guide",
    fileName: "02-user-guide.md",
    tabLabelVi: "02 Hướng Dẫn",
    tabLabelEn: "02 User Guide",
    content: userGuideDocRaw
  },
  {
    id: "tech-architecture",
    fileName: "03-tech-architecture.md",
    tabLabelVi: "03 Công Nghệ",
    tabLabelEn: "03 Tech Stack",
    content: techArchDocRaw
  },
  {
    id: "engineering-skills",
    fileName: "04-engineering-skills.md",
    tabLabelVi: "04 Kỹ Năng",
    tabLabelEn: "04 Skills Matrix",
    content: skillsDocRaw
  }
] as const;

export interface MarkdownHeadingItem {
  readonly id: string;
  readonly level: number;
  readonly text: string;
}

export type MarkdownBlock =
  | { readonly type: "heading"; readonly level: 1 | 2 | 3 | 4; readonly id: string; readonly text: string }
  | { readonly type: "paragraph"; readonly text: string }
  | { readonly type: "code"; readonly lang: string; readonly code: string }
  | { readonly type: "blockquote"; readonly lines: readonly string[] }
  | { readonly type: "list"; readonly ordered: boolean; readonly items: readonly string[] }
  | { readonly type: "table"; readonly headers: readonly string[]; readonly rows: readonly (readonly string[])[] }
  | { readonly type: "hr" };

function slugifyHeading(text: string, index: number): string {
  const clean = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `doc-sec-${index}-${clean || "section"}`;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|") || !trimmed.includes("-")) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;
  let headingCounter = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^```/.test(trimmed)) {
      const lang = trimmed.slice(3).trim() || "text";
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: "code", lang, code: codeLines.join("\n") });
      continue;
    }

    if (/^([-*_]){3,}$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      const text = headingMatch[2].trim();
      blocks.push({
        type: "heading",
        level,
        id: slugifyHeading(text, headingCounter++),
        text
      });
      i += 1;
      continue;
    }

    if (trimmed.startsWith("|") && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headers = splitTableRow(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ type: "blockquote", lines: quoteLines });
      continue;
    }

    const isUnordered = /^[-*]\s+/.test(trimmed);
    const isOrdered = /^\d+\.\s+/.test(trimmed);
    if (isUnordered || isOrdered) {
      const items: string[] = [];
      const itemPattern = isOrdered ? /^\d+\.\s+(.+)$/ : /^[-*]\s+(.+)$/;
      while (i < lines.length) {
        const cur = lines[i].trim();
        const match = itemPattern.exec(cur);
        if (match) {
          items.push(match[1]);
          i += 1;
        } else if (cur && /^\s{2,}/.test(lines[i]) && items.length > 0) {
          items[items.length - 1] = `${items[items.length - 1]} ${cur}`;
          i += 1;
        } else {
          break;
        }
      }
      blocks.push({ type: "list", ordered: isOrdered, items });
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        /^```/.test(cur) ||
        /^#{1,4}\s+/.test(cur) ||
        /^([-*_]){3,}$/.test(cur) ||
        cur.startsWith(">") ||
        /^[-*]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        (cur.startsWith("|") && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }
    blocks.push({ type: "paragraph", text: paraLines.join(" ") });
  }

  return blocks;
}

export function extractTocHeadings(blocks: readonly MarkdownBlock[]): MarkdownHeadingItem[] {
  const out: MarkdownHeadingItem[] = [];
  for (const b of blocks) {
    if (b.type === "heading" && b.level === 2) {
      out.push({ id: b.id, level: b.level, text: b.text });
    }
  }
  return out;
}

function isSafeExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

/**
 * Pure React JSX inline Markdown renderer (bold, inline code, italic, safe https links).
 * Uses structured React elements exclusively with protocol allow-listing.
 */
function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*\s][^*]*\*)/g;
  let lastIdx = 0;
  let tokenIdx = 0;

  for (const match of text.matchAll(tokenRegex)) {
    const start = match.index ?? 0;
    if (start > lastIdx) {
      nodes.push(text.slice(lastIdx, start));
    }

    const token = match[0];
    const key = `${keyPrefix}-${tokenIdx++}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key}>{renderInlineMarkdown(token.slice(2, -2), `${key}-b`)}</strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith("[") && token.endsWith(")")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeExternalUrl(linkMatch[2])) {
        nodes.push(
          <a
            key={key}
            href={linkMatch[2].trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="docs-ext-link"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(linkMatch ? linkMatch[1] : token);
      }
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    } else {
      nodes.push(token);
    }

    lastIdx = start + token.length;
  }

  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }

  return nodes;
}

export interface ProjectDocsDrawerProps {
  readonly locale?: Locale;
}

export const ProjectDocsDrawer: React.FC<ProjectDocsDrawerProps> = ({ locale = "en" }) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [activeTabIdx, setActiveTabIdx] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const scrollPaneRef = useRef<HTMLDivElement | null>(null);
  const wasPausedDispatchedRef = useRef<boolean>(false);

  const activeDoc = PROJECT_DOCS[activeTabIdx] ?? PROJECT_DOCS[0];

  const blocks = useMemo(() => parseMarkdownBlocks(activeDoc.content), [activeDoc.content]);
  const tocHeadings = useMemo(() => extractTocHeadings(blocks), [blocks]);

  // Dispatch tvt:pause-bg-webgl whenever the Docs Reader opens/closes (0% background GPU while reading!)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isOpen) {
      wasPausedDispatchedRef.current = true;
      window.dispatchEvent(new CustomEvent("tvt:pause-bg-webgl", { detail: { paused: true } }));
    } else if (wasPausedDispatchedRef.current) {
      wasPausedDispatchedRef.current = false;
      window.dispatchEvent(new CustomEvent("tvt:pause-bg-webgl", { detail: { paused: false } }));
    }
  }, [isOpen]);

  // Ensure background WebGL resumes cleanly if component unmounts while open
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && wasPausedDispatchedRef.current) {
        wasPausedDispatchedRef.current = false;
        window.dispatchEvent(new CustomEvent("tvt:pause-bg-webgl", { detail: { paused: false } }));
      }
    };
  }, []);

  // Capture Escape to close drawer and block background studio single-key shortcuts while reading
  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;
    const onKeyDown = (ev: KeyboardEvent): void => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        setIsOpen(false);
        return;
      }
      if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && /^[1-5rRlL? ]$/.test(ev.key)) {
        ev.stopPropagation();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [isOpen]);

  useEffect(() => {
    if (scrollPaneRef.current) {
      scrollPaneRef.current.scrollTop = 0;
    }
    setCopied(false);
  }, [activeTabIdx, isOpen]);

  const handleCopyMarkdown = (): void => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard
        .writeText(activeDoc.content)
        .then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        })
        .catch(() => {
          setCopied(false);
        });
    }
  };

  const handleJumpToSection = (headingId: string): void => {
    const el = scrollPaneRef.current?.querySelector(`#${headingId}`);
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "start" });
    }
  };

  const drawerNode =
    isOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            className="docs-modal-backdrop"
            role="presentation"
            onClick={(ev) => {
              if (ev.target === ev.currentTarget) setIsOpen(false);
            }}
          >
            <section
              className="docs-modal-shell"
              role="dialog"
              aria-modal="true"
              aria-label={
                locale === "vi"
                  ? "Tài Liệu Kỹ Thuật CarbonTrace ESG"
                  : "CarbonTrace ESG Engineering Documentation"
              }
              data-testid="project-docs-drawer"
            >
              <header className="docs-modal-header">
                <div className="docs-modal-brand">
                  <span className="docs-modal-accent" />
                  <h2 className="docs-modal-title">
                    {locale === "vi"
                      ? "CARBONTRACE ESG // TÀI LIỆU & KIẾN TRÚC"
                      : "CARBONTRACE ESG // DOCS & ARCHITECTURE"}
                  </h2>
                  <span className="docs-file-badge">{activeDoc.fileName}</span>
                  <span className="docs-gpu-pill">
                    {locale === "vi" ? "WEBGL TẠM DỪNG · 0% GPU" : "WEBGL PAUSED · 0% GPU"}
                  </span>
                </div>

                <div className="docs-modal-actions">
                  <button
                    type="button"
                    className={`docs-head-btn ${copied ? "copied" : ""}`}
                    onClick={handleCopyMarkdown}
                  >
                    {copied
                      ? locale === "vi"
                        ? "ĐÃ SAO CHÉP"
                        : "COPIED"
                      : locale === "vi"
                        ? "SAO CHÉP .MD"
                        : "COPY MARKDOWN"}
                  </button>
                  <button
                    type="button"
                    className="docs-head-btn close-btn"
                    onClick={() => setIsOpen(false)}
                    aria-label={locale === "vi" ? "Đóng tài liệu" : "Close documentation"}
                  >
                    {locale === "vi" ? "ĐÓNG (ESC)" : "CLOSE (ESC)"}
                  </button>
                </div>
              </header>

              <nav
                className="docs-tabs-bar"
                role="tablist"
                aria-label={locale === "vi" ? "Danh mục tài liệu" : "Documentation sections"}
              >
                {PROJECT_DOCS.map((doc, idx) => {
                  const isActive = idx === activeTabIdx;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-testid={`project-docs-tab-${idx}`}
                      className={`docs-tab-btn ${isActive ? "active" : ""}`}
                      onClick={() => setActiveTabIdx(idx)}
                    >
                      <span>{locale === "vi" ? doc.tabLabelVi : doc.tabLabelEn}</span>
                      <span className="docs-tab-sub">{doc.fileName}</span>
                    </button>
                  );
                })}
              </nav>

              {tocHeadings.length > 0 && (
                <div className="docs-jump-bar" aria-label="Quick section jump">
                  <span className="docs-jump-label">
                    {locale === "vi" ? "Mục Nhanh:" : "Jump:"}
                  </span>
                  {tocHeadings.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="docs-jump-chip"
                      onClick={() => handleJumpToSection(item.id)}
                      title={item.text}
                    >
                      {item.text}
                    </button>
                  ))}
                </div>
              )}

              <div ref={scrollPaneRef} className="docs-reader-scroll">
                <article className="docs-prose">
                  {blocks.map((block, bIdx) => {
                    const key = `${activeDoc.id}-b-${bIdx}`;
                    switch (block.type) {
                      case "heading": {
                        const content = renderInlineMarkdown(block.text, key);
                        if (block.level === 1) return <h1 key={key} id={block.id}>{content}</h1>;
                        if (block.level === 2) return <h2 key={key} id={block.id}>{content}</h2>;
                        if (block.level === 3) return <h3 key={key} id={block.id}>{content}</h3>;
                        return <h4 key={key} id={block.id}>{content}</h4>;
                      }
                      case "paragraph":
                        return <p key={key}>{renderInlineMarkdown(block.text, key)}</p>;
                      case "code":
                        return (
                          <div key={key} className="docs-code-block">
                            <div className="docs-code-lang">{block.lang}</div>
                            <pre>
                              <code>{block.code}</code>
                            </pre>
                          </div>
                        );
                      case "blockquote":
                        return (
                          <blockquote key={key} className="docs-blockquote">
                            {block.lines.map((line, qIdx) => (
                              <p key={`${key}-q-${qIdx}`}>
                                {renderInlineMarkdown(line, `${key}-q-${qIdx}`)}
                              </p>
                            ))}
                          </blockquote>
                        );
                      case "list": {
                        const ListTag = block.ordered ? "ol" : "ul";
                        return (
                          <ListTag key={key}>
                            {block.items.map((item, lIdx) => (
                              <li key={`${key}-li-${lIdx}`}>
                                {renderInlineMarkdown(item, `${key}-li-${lIdx}`)}
                              </li>
                            ))}
                          </ListTag>
                        );
                      }
                      case "table":
                        return (
                          <div key={key} className="docs-table-wrap">
                            <table className="docs-table">
                              <thead>
                                <tr>
                                  {block.headers.map((h, hIdx) => (
                                    <th key={`${key}-th-${hIdx}`}>
                                      {renderInlineMarkdown(h, `${key}-th-${hIdx}`)}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {block.rows.map((row, rIdx) => (
                                  <tr key={`${key}-tr-${rIdx}`}>
                                    {row.map((cell, cIdx) => (
                                      <td key={`${key}-td-${rIdx}-${cIdx}`}>
                                        {renderInlineMarkdown(cell, `${key}-td-${rIdx}-${cIdx}`)}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        );
                      case "hr":
                        return <hr key={key} className="docs-hr" />;
                    }
                  })}
                </article>
              </div>
            </section>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        className="docs-launcher-btn"
        data-testid="project-docs-launcher"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
        title={
          locale === "vi"
            ? "Mở bộ 4 tài liệu dự án & kiến trúc kỹ thuật"
            : "Open 4-part project documentation & architecture dossier"
        }
      >
        <svg
          className="docs-launcher-icon"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 2h7l3 3v9H3V2z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="miter"
          />
          <path
            d="M5.5 7.5h5M5.5 10.5h5"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </svg>
        <span>{locale === "vi" ? "Tài Liệu" : "Docs & Tech"}</span>
      </button>
      {drawerNode}
    </>
  );
};

export default ProjectDocsDrawer;
