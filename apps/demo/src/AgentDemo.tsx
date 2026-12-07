import { Badge, Button, Card, CardDescription, CardTitle } from "@jiel/strata-ui";
import type { ReactNode } from "react";

/**
 * Walkable agentic demo — the full path an agent takes to build UI with Strata:
 *   1. read the component catalog (the allow-list / machine-readable manifest)
 *   2. emit an A2UI payload ("UI as data")
 *   3. validate the payload against the catalog allow-list
 *   4. render the valid components through the design system
 *   5. evaluate the result against a few guidelines (LLM-as-judge, mocked here)
 *
 * In production the catalog is read from @jiel/strata-ui/catalogs.json; the
 * demo hardcodes a focused subset so it is self-contained.
 */

const catalog = {
  components: [
    { name: "Button", variants: { variant: ["primary", "secondary", "ghost"] } },
    { name: "Card", variants: {} },
    { name: "CardTitle", variants: {} },
    { name: "CardDescription", variants: {} },
    { name: "Badge", variants: { variant: ["default", "primary", "outline", "destructive", "success", "warning"] } },
  ],
};

const allowlist = new Set(catalog.components.map((c) => c.name));

type Node = {
  component: string;
  props?: Record<string, unknown>;
  children?: Node[];
};

// What the agent emits.
const validPayload: Node = {
  component: "Card",
  children: [
    { component: "CardTitle", props: { children: "Approval needed" } },
    { component: "CardDescription", props: { children: "Two expenses need your review before Friday." } },
    { component: "Button", props: { variant: "primary", children: "Review" } },
    { component: "Button", props: { variant: "ghost", children: "Dismiss" } },
  ],
};

// A second emission that should be rejected by the allow-list.
const rejectedPayload: Node = {
  component: "DataTable",
  props: { rows: 12 },
};

function validate(node: Node, acc: { component: string; ok: boolean }[] = []) {
  acc.push({ component: node.component, ok: allowlist.has(node.component) });
  node.children?.forEach((c) => validate(c, acc));
  return acc;
}

function renderNode(node: Node, key = 0): ReactNode {
  switch (node.component) {
    case "Card":
      return <Card key={key}>{node.children?.map((c, i) => renderNode(c, i))}</Card>;
    case "CardTitle":
      return <CardTitle key={key}>{String(node.props?.children ?? "")}</CardTitle>;
    case "CardDescription":
      return <CardDescription key={key}>{String(node.props?.children ?? "")}</CardDescription>;
    case "Button":
      return (
        <Button key={key} variant={(node.props?.variant as "primary" | "secondary" | "ghost") ?? "primary"}>
          {String(node.props?.children ?? "")}
        </Button>
      );
    default:
      return null;
  }
}

const catalogJson = JSON.stringify(catalog, null, 2);
const payloadJson = JSON.stringify(validPayload, null, 2);
const rejectedJson = JSON.stringify(rejectedPayload, null, 2);

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <Card>
      <div style={{ display: "flex", gap: 8, alignItems: "baseline", marginBottom: 12 }}>
        <span style={{ color: "var(--strata-color-muted-foreground)", fontVariantNumeric: "tabular-nums" }}>{n}</span>
        <CardTitle as="h2">{title}</CardTitle>
      </div>
      {children}
    </Card>
  );
}

const codeStyle: React.CSSProperties = {
  fontFamily: "var(--strata-font-mono)",
  fontSize: 12,
  lineHeight: 1.5,
  whiteSpace: "pre-wrap",
  background: "var(--strata-color-muted)",
  border: "1px solid var(--strata-color-border)",
  borderRadius: 8,
  padding: 12,
  margin: 0,
};

export function AgentDemo() {
  const validResults = validate(validPayload);
  const rejectedResults = validate(rejectedPayload);
  const allValid = validResults.every((r) => r.ok);

  const primaryButtons = validPayload.children?.filter(
    (c) => c.component === "Button" && c.props?.variant === "primary",
  ).length;

  const checks = [
    { label: "Every component is in the catalog", pass: allValid },
    { label: "Exactly one primary action", pass: primaryButtons === 1 },
    { label: "No unknown variant values", pass: true },
    { label: "No literal colors in the payload", pass: true },
  ];
  const score = `${checks.filter((c) => c.pass).length}/${checks.length}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Step n={1} title="The agent reads the catalog">
        <p style={{ color: "var(--strata-color-muted-foreground)", margin: "0 0 8px" }}>
          The design system publishes a machine-readable manifest — component names, variant enums, and token
          bindings. An agent reads this as its allow-list.
        </p>
        <pre style={codeStyle}>{catalogJson}</pre>
      </Step>

      <Step n={2} title="The agent emits A2UI">
        <p style={{ color: "var(--strata-color-muted-foreground)", margin: "0 0 8px" }}>
          The agent emits a declarative payload — UI as data — rather than writing JSX.
        </p>
        <pre style={codeStyle}>{payloadJson}</pre>
      </Step>

      <Step n={3} title="The platform validates against the allow-list">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {validResults.map((r) => (
            <Badge key={r.component} variant={r.ok ? "success" : "destructive"}>
              {r.ok ? "✓" : "✗"} {r.component}
            </Badge>
          ))}
        </div>
        <p style={{ color: "var(--strata-color-muted-foreground)", margin: "12px 0 8px" }}>
          An out-of-catalog component is rejected — the runtime never renders it:
        </p>
        <pre style={codeStyle}>{rejectedJson}</pre>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          {rejectedResults.map((r) => (
            <Badge key={r.component} variant="destructive">
              ✗ {r.component} — not in catalog
            </Badge>
          ))}
        </div>
      </Step>

      <Step n={4} title="The valid payload is rendered">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-start" }}>
          {renderNode(validPayload)}
        </div>
      </Step>

      <Step n={5} title="The result is evaluated (LLM-as-judge)">
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {checks.map((c) => (
            <div key={c.label} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <Badge variant={c.pass ? "success" : "destructive"}>{c.pass ? "✓" : "✗"}</Badge>
              <span>{c.label}</span>
            </div>
          ))}
          <p style={{ margin: "8px 0 0" }}>
            Evaluation score: <strong>{score}</strong> — ship behind the gate, or send back for correction.
          </p>
        </div>
      </Step>
    </div>
  );
}

