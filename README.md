# rlz-ui

rlz-ui combines production-ready React components with a visual Creator to
help you build an interface that matches your product. Start with components
that work out of the box, customize their look, and bring your design into your
project without building a design system from scratch.

Built for React, Next.js and Vite with TypeScript, Tailwind CSS v4 and Base UI.

## Why rlz-ui

- **Production-ready components.** Start with a complete set of accessible UI
  building blocks instead of wiring primitives and styles from scratch.
- **You own the source.** Components are added to your project as editable
  files, so you can adjust their structure, styles and API directly.
- **Visual customization.** Shape colors, typography, animations and component
  styles in the Creator and preview the result as you go.
- **Reusable presets.** Save your design as a preset and reuse it across your
  project, so new components match the rest of your UI automatically.

## Quick start

Works with existing React, Next.js and Vite projects using TypeScript and
Tailwind CSS v4+.

Initialize rlz-ui in your project:

```bash
npx rlz-ui@latest init
```

Then add your first component:

```bash
npx rlz-ui@latest add button
```

The CLI detects your framework, TypeScript and Tailwind setup, installs the
required dependencies and adds the component as source in your project. Run
commands from your project root.

### Use a Creator preset

Customize your theme and component styles in the Creator, preview them on real
components, then export the result as a JSON preset and apply it during
initialization:

```bash
npx rlz-ui@latest init --preset ./my-preset.json
```

Your preset is saved with your project and applied automatically when you add
components later:

```bash
npx rlz-ui@latest add dialog
```

## Components

rlz-ui includes 50 components and 2 hooks, built on Base UI primitives and
styled with Tailwind CSS v4.

**Form and input:** Autocomplete, Button, Checkbox, Combobox, Field, Fieldset,
Form, Input, Input Group, Label, Number Field, OTP Field, Radio Group, Select,
Slider, Switch, Textarea, Toggle.

**Layout and navigation:** Accordion, Breadcrumb, Collapsible, Command, Context
Menu, Drawer, Group, Listbox, Menu, Menubar, Popover, Preview Card, Scroll Area,
Separator, Sidebar, Table, Tabs, Toolbar, Tooltip.

**Feedback and display:** Alert, Alert Dialog, Avatar, Badge, Card, Chart,
Dialog, Empty, Kbd, Meter, Progress, Skeleton, Toast.

**Hooks:** `use-copy-to-clipboard`, `use-mobile`.

## Using components

Components are copied into your project, for example at
`src/components/ui/button.tsx`. Import them from your local files and use them
like any other React component:

```tsx
import { Button } from "@/components/ui/button";

export function Actions() {
  return (
    <>
      <Button>Get started</Button>
      <Button variant="outline" size="sm">
        Learn more
      </Button>
    </>
  );
}
```

Installed source files are yours to edit. Re-adding a component asks before
replacing it, or use `npx rlz-ui@latest add <name> --overwrite` to replace it
without confirmation.

## CLI

| Command                         | Description                                   |
| ------------------------------- | --------------------------------------------- |
| `npx rlz-ui@latest init`        | Set up rlz-ui in an existing project          |
| `npx rlz-ui@latest add <name>`  | Add a component, hook or lib to your project  |
| `npx rlz-ui@latest list`        | List available items; filter with `--type`    |
| `npx rlz-ui@latest info <name>` | Show an item's details and dependencies       |

Use `--help` on any command to see its options.

## Documentation

The full documentation lives in the
[rlz-ui documentation](https://github.com/Rlzee/rlz-ui/tree/main/apps/docs/content/docs)
and covers installation, configuration, components, presets and the complete
CLI reference.

## License

[MIT](./LICENSE.md)
