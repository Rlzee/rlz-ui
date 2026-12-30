import { NumberField } from "@rlzee/ui/components/ui/number-field";

export default function Example() {
  return (
    <NumberField defaultValue={0}>
      <NumberField.Group>
        <NumberField.Decrement />
        <NumberField.Separator />
        <NumberField.Input />
        <NumberField.Separator />
        <NumberField.Increment />
      </NumberField.Group>
    </NumberField>
  );
}
