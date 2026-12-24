"use client";

import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { Check, Copy } from "lucide-react";

/**
 * Strict XSS sanitization schema executed BEFORE rehypeKatex & rehypeHighlight.
 * Preserves math classes emitted by remark-math while stripping unsafe attributes/URLs.
 */
const safeMarkdownSchema = {
  ...defaultSchema,
  protocols: {
    ...defaultSchema.protocols,
    href: ["http", "https", "mailto"],
    src: ["http", "https"],
  },
  attributes: {
    ...defaultSchema.attributes,
    code: [
      ...(defaultSchema.attributes?.code || []),
      ["className", /^language-./, "math-inline", "math-display"],
    ],
    span: [
      ...(defaultSchema.attributes?.span || []),
      ["className", "math-inline", "math-display"],
    ],
    div: [
      ...(defaultSchema.attributes?.div || []),
      ["className", "math-display"],
    ],
  },
};

function extractTextFromChildren(node: React.ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractTextFromChildren).join("");
  if (React.isValidElement(node)) {
    const props = node.props as { children?: React.ReactNode };
    return extractTextFromChildren(props.children);
  }
  return "";
}

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = React.useState(false);

  const match = /language-([\w-]+)/.exec(className || "");
  const language = match?.[1] || "text";
  const rawCode = extractTextFromChildren(children).replace(/\n$/, "");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-[#2D2D2D] bg-[#0D1117] text-[#E6EDF3]">
      <div className="flex items-center justify-between bg-[#161B22] px-4 py-2 text-xs text-[#9BA3AF]">
        <span className="font-mono lowercase">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-[#C9D1D9] transition-colors hover:bg-white/10 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">Disalin</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-4">
        <pre className="!m-0 !bg-transparent !p-0">
          <code className={className}>{children}</code>
        </pre>
      </div>
    </div>
  );
}

export const MarkdownRenderer = React.memo(function MarkdownRenderer({
  content,
}: {
  content: string;
}) {
  return (
    <div className="ruvo-markdown">
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[
          [rehypeSanitize, safeMarkdownSchema],
          rehypeKatex,
          [rehypeHighlight, { detect: true, ignoreMissing: true }],
        ]}
        components={{
          pre({ children }) {
            // Unwrap default <pre> so our CodeBlock controls the header + wrapper
            if (React.isValidElement(children)) {
              const codeProps = children.props as {
                className?: string;
                children?: React.ReactNode;
              };
              return (
                <CodeBlock className={codeProps.className}>
                  {codeProps.children}
                </CodeBlock>
              );
            }
            return <pre>{children}</pre>;
          },
          a({ href, children }) {
            const safeHref =
              href && /^(https?:|mailto:)/i.test(href) ? href : undefined;
            return (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-3 hover:opacity-80"
              >
                {children}
              </a>
            );
          },
          table({ children }) {
            return (
              <div className="my-4 w-full overflow-x-auto">
                <table>{children}</table>
              </div>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});
