# Figma projection — write-to-canvas plan

Generated from the deployed contract (`tokens/*.json` + `catalogs.json`).
Feed this to the Figma MCP agent (`write_to_canvas`) to project the contract back to Figma.

- **Library:** Strata
- **Variables:** 57
- **Components:** 20

## Variables

| Name | Type | Light | Dark |
|---|---|---|---|
| `color.primary.50` | COLOR | `#eef4ff` | `#172554` |
| `color.primary.100` | COLOR | `#d9e6ff` | `#1e3a8a` |
| `color.primary.500` | COLOR | `#2563eb` | `#3b82f6` |
| `color.primary.600` | COLOR | `#1d4ed8` | `#60a5fa` |
| `color.primary.700` | COLOR | `#1e40af` | `#93c5fd` |
| `color.gray.50` | COLOR | `#f8fafc` | `#0f172a` |
| `color.gray.100` | COLOR | `#f1f5f9` | `#1e293b` |
| `color.gray.200` | COLOR | `#e2e8f0` | `#334155` |
| `color.gray.300` | COLOR | `#cbd5e1` | `#475569` |
| `color.gray.500` | COLOR | `#64748b` | `#64748b` |
| `color.gray.700` | COLOR | `#334155` | `#cbd5e1` |
| `color.gray.900` | COLOR | `#0f172a` | `#f8fafc` |
| `color.background` | COLOR | `#ffffff` | `#0f172a` |
| `color.foreground` | COLOR | `#0f172a` | `#f1f5f9` |
| `color.muted` | COLOR | `#f1f5f9` | `#1e293b` |
| `color.mutedForeground` | COLOR | `#64748b` | `#94a3b8` |
| `color.border` | COLOR | `#e2e8f0` | `#334155` |
| `color.accent` | COLOR | `#2563eb` | `#3b82f6` |
| `color.accentForeground` | COLOR | `#ffffff` | `#ffffff` |
| `color.destructive` | COLOR | `#dc2626` | `#ef4444` |
| `color.destructiveSoft` | COLOR | `#fee2e2` | `#450a0a` |
| `color.success` | COLOR | `#16a34a` | `#4ade80` |
| `color.successSoft` | COLOR | `#dcfce7` | `#14532d` |
| `color.warning` | COLOR | `#d97706` | `#fbbf24` |
| `color.warningSoft` | COLOR | `#fef3c7` | `#451a03` |
| `space.1` | FLOAT | `4px` | `4px` |
| `space.2` | FLOAT | `8px` | `8px` |
| `space.3` | FLOAT | `12px` | `12px` |
| `space.4` | FLOAT | `16px` | `16px` |
| `space.5` | FLOAT | `20px` | `20px` |
| `space.6` | FLOAT | `24px` | `24px` |
| `space.8` | FLOAT | `32px` | `32px` |
| `radius.sm` | FLOAT | `6px` | `6px` |
| `radius.md` | FLOAT | `10px` | `10px` |
| `radius.lg` | FLOAT | `14px` | `14px` |
| `radius.full` | FLOAT | `9999px` | `9999px` |
| `font.sans` | STRING | `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` | `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` |
| `font.mono` | STRING | `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` | `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` |
| `font.numeric` | STRING | `tabular-nums` | `tabular-nums` |
| `font.size.xs` | FLOAT | `0.75rem` | `0.75rem` |
| `font.size.sm` | FLOAT | `0.875rem` | `0.875rem` |
| `font.size.base` | FLOAT | `1rem` | `1rem` |
| `font.size.lg` | FLOAT | `1.125rem` | `1.125rem` |
| `font.size.xl` | FLOAT | `1.5rem` | `1.5rem` |
| `font.size.2xl` | FLOAT | `1.875rem` | `1.875rem` |
| `font.size.3xl` | FLOAT | `2.25rem` | `2.25rem` |
| `font.lineHeight.tight` | FLOAT | `1.25` | `1.25` |
| `font.lineHeight.normal` | FLOAT | `1.5` | `1.5` |
| `font.weight.normal` | FLOAT | `400` | `400` |
| `font.weight.medium` | FLOAT | `500` | `500` |
| `font.weight.semibold` | FLOAT | `600` | `600` |
| `font.weight.bold` | FLOAT | `700` | `700` |
| `shadow.sm` | STRING | `0 1px 2px rgb(0 0 0 / 0.05)` | `0 1px 2px rgb(0 0 0 / 0.05)` |
| `shadow.md` | STRING | `0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)` | `0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)` |
| `motion.duration.fast` | FLOAT | `120ms` | `120ms` |
| `motion.duration.normal` | FLOAT | `200ms` | `200ms` |
| `motion.easing.standard` | STRING | `cubic-bezier(0.2, 0, 0, 1)` | `cubic-bezier(0.2, 0, 0, 1)` |

## Components

### Badge

| Property | Type | Options | Default |
|---|---|---|---|
| variant | VARIANT | default, primary, outline, destructive, success, warning | default |

| Binding | Variable |
|---|---|
| background | `color.accent` |
| foreground | `color.accentForeground` |
| radius | `radius.full` |
| fontSize | `font.size.xs` |
| fontWeight | `font.weight.semibold` |

### Button

| Property | Type | Options | Default |
|---|---|---|---|
| variant | VARIANT | primary, secondary, ghost | primary |
| size | VARIANT | sm, md, lg | md |

| Binding | Variable |
|---|---|
| background | `color.accent` |
| foreground | `color.accentForeground` |
| radius | `radius.md` |
| fontFamily | `font.sans` |
| fontSize | `font.size.sm` |
| fontWeight | `font.weight.medium` |

### Card

_No variant properties._

| Binding | Variable |
|---|---|
| background | `color.background` |
| border | `color.border` |
| radius | `radius.lg` |
| shadow | `shadow.sm` |

### CardDescription

_No variant properties._

### CardTitle

_No variant properties._

### Dialog

_No variant properties._

| Binding | Variable |
|---|---|
| background | `color.background` |
| border | `color.border` |
| radius | `radius.lg` |
| shadow | `shadow.md` |

### EmptyState

_No variant properties._

| Binding | Variable |
|---|---|
| foreground | `color.mutedForeground` |
| background | `color.muted` |

### Input

_No variant properties._

| Binding | Variable |
|---|---|
| background | `color.background` |
| border | `color.border` |
| foreground | `color.foreground` |
| radius | `radius.md` |
| fontSize | `font.size.sm` |

### Metric

| Property | Type | Options | Default |
|---|---|---|---|
| tone | VARIANT | positive, negative, neutral | — |

| Binding | Variable |
|---|---|
| foreground | `color.foreground` |
| fontSize | `font.size.3xl` |
| fontWeight | `font.weight.bold` |
| numeric | `font.numeric` |

### SegmentedControl

_No variant properties._

| Binding | Variable |
|---|---|
| background | `color.muted` |
| foreground | `color.foreground` |
| radius | `radius.md` |

### Select

_No variant properties._

| Binding | Variable |
|---|---|
| background | `color.background` |
| border | `color.border` |
| foreground | `color.foreground` |
| radius | `radius.md` |
| fontSize | `font.size.sm` |

### Skeleton

_No variant properties._

| Binding | Variable |
|---|---|
| background | `color.muted` |
| radius | `radius.md` |

### Table

_No variant properties._

| Binding | Variable |
|---|---|
| border | `color.border` |
| foreground | `color.foreground` |

### TableBody

_No variant properties._

### TableCell

| Property | Type | Options | Default |
|---|---|---|---|
| align | VARIANT | left, right | — |

### TableHead

_No variant properties._

### TableHeaderCell

| Property | Type | Options | Default |
|---|---|---|---|
| align | VARIANT | left, right | — |

### TableRow

_No variant properties._

### Tabs

_No variant properties._

| Binding | Variable |
|---|---|
| foreground | `color.mutedForeground` |
| radius | `radius.md` |

### Tooltip

_No variant properties._

| Binding | Variable |
|---|---|
| background | `color.foreground` |
| foreground | `color.background` |
| radius | `radius.sm` |
| fontSize | `font.size.xs` |
