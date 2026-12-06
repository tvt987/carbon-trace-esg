import { describe, expect, it } from "vitest";
import overviewMd from "../../../docs/01-project-overview.md?raw";
import userGuideMd from "../../../docs/02-user-guide.md?raw";
import techArchMd from "../../../docs/03-tech-architecture.md?raw";
import skillsMd from "../../../docs/04-engineering-skills.md?raw";
import drawerSourceRaw from "../ProjectDocsDrawer.tsx?raw";
import drawerCssRaw from "../../styles/projectDocs.css?raw";
import {
  PROJECT_DOCS,
  extractTocHeadings,
  parseMarkdownBlocks
} from "../ProjectDocsDrawer";

const EMOJI_AND_DINGBAT_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]|\p{Extended_Pictographic}/u;
const RAW_HTML_INJECTION_RE = /<\s*(script|iframe|object|embed|svg|img|style)\b|on(error|load|click)\s*=|javascript:/i;

describe("Wave 18 Project Documentation Dossier & Interactive Docs Reader", () => {
  it("loads all 4 standalone Markdown documentation files non-empty and registers them in PROJECT_DOCS", () => {
    const rawFiles = [overviewMd, userGuideMd, techArchMd, skillsMd];
    expect(PROJECT_DOCS).toHaveLength(4);
    expect(PROJECT_DOCS.map((d) => d.fileName)).toEqual([
      "01-project-overview.md",
      "02-user-guide.md",
      "03-tech-architecture.md",
      "04-engineering-skills.md"
    ]);

    rawFiles.forEach((raw, idx) => {
      expect(raw.trim().length).toBeGreaterThan(3000);
      expect(PROJECT_DOCS[idx].content).toBe(raw);
    });
  });

  it("contains factual bilingual project sections, Living World actors, EU CBAM/ETS & W3C DPP details", () => {
    // 01 Overview
    expect(overviewMd).toContain("2023/956");
    expect(overviewMd).toContain("2026/1740");
    expect(overviewMd).toContain("MV Northern Lights");
    expect(overviewMd).toContain("CN 7208");
    expect(overviewMd).toContain("3cfd4575a480af263965324ee5552ab46f3b9fc82b26489a539696b3ac4d256c");

    // 02 User Guide
    expect(userGuideMd).toContain("MV Northern Lights");
    expect(userGuideMd).toContain("Subsea Inject");
    expect(userGuideMd).toContain("Drone Audit");
    expect(userGuideMd).toContain("CBAM Verified");
    expect(userGuideMd).toContain("EU ETS");
    expect(userGuideMd).toContain("W3C");
    expect(userGuideMd).toContain("DPP");
    expect(userGuideMd).toContain("148 BAR");
    expect(userGuideMd).toContain("0.00 PPM");

    // 03 Tech Architecture
    expect(techArchMd).toContain(".NET 10");
    expect(techArchMd).toContain("WaterFresnelGLSL");
    expect(techArchMd).toContain("SectionCutawayGLSL");
    expect(techArchMd).toContain("SwiftShader");
    expect(techArchMd).toContain("PointLight");
    expect(techArchMd).toContain("tvt:pause-bg-webgl");
    expect(techArchMd).toContain("OWASP CSP");

    // 04 Engineering Skills
    expect(skillsMd).toContain("Solution Architect");
    expect(skillsMd).toContain("ADR-001");
    expect(skillsMd).toContain("FIPS 180-4");
    expect(skillsMd).toContain("InstancedMesh");
    expect(skillsMd).toContain("fenceSync");
  });

  it("parses headings, tables, lists, and code blocks cleanly across all 4 docs via pure JSX block parser", () => {
    for (const doc of PROJECT_DOCS) {
      const blocks = parseMarkdownBlocks(doc.content);
      const headings = extractTocHeadings(blocks);
      expect(blocks.length).toBeGreaterThan(10);
      expect(blocks.some((b) => b.type === "heading" && b.level === 1)).toBe(true);
      expect(blocks.some((b) => b.type === "table")).toBe(true);
      expect(blocks.some((b) => b.type === "list")).toBe(true);
      expect(headings.length).toBeGreaterThanOrEqual(3);
    }

    const techBlocks = parseMarkdownBlocks(techArchMd);
    expect(techBlocks.some((b) => b.type === "code")).toBe(true);
  });

  it("enforces zero UI emojis, zero dingbats, and zero raw HTML injection tags in all 4 docs", () => {
    for (const doc of PROJECT_DOCS) {
      expect(EMOJI_AND_DINGBAT_RE.test(doc.content)).toBe(false);
      expect(RAW_HTML_INJECTION_RE.test(doc.content)).toBe(false);
    }
  });

  it("enforces zero-XSS SAST invariants, WebGL pause event, testids, and zero backdrop-filter in Docs Reader", () => {
    expect(drawerSourceRaw).not.toMatch(/dangerouslySetInnerHTML/);
    expect(drawerSourceRaw).not.toMatch(/\.innerHTML\b/);
    expect(drawerSourceRaw).not.toMatch(/\beval\s*\(/);
    expect(drawerSourceRaw).not.toMatch(/\bnew\s+Function\b/);
    expect(EMOJI_AND_DINGBAT_RE.test(drawerSourceRaw)).toBe(false);
    expect(EMOJI_AND_DINGBAT_RE.test(drawerCssRaw)).toBe(false);

    expect(drawerSourceRaw).toContain("tvt:pause-bg-webgl");
    expect(drawerSourceRaw).toContain('data-testid="project-docs-launcher"');
    expect(drawerSourceRaw).toContain('data-testid="project-docs-drawer"');
    expect(drawerSourceRaw).toContain("project-docs-tab-");

    expect(drawerCssRaw).not.toContain("backdrop-filter");
    expect(drawerCssRaw).not.toContain("overscroll-behavior: contain");
  });
});
