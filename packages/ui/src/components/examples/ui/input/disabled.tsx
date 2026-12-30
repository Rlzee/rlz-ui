import { Input } from "@rlzee/ui/components/ui/input";

export default function Example() {
  return (
    <Input
      disabled
      className="w-64"
      aria-label="Enter text"
      placeholder="Enter text"
      type="text"
    />
  );
}
