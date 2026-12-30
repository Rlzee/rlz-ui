import { NumberField } from "@rlzee/ui/components/ui/number-field";

export default function Example() {
  return (
    <div className="grid gap-3">
      <NumberField defaultValue={0} disabled>
        <NumberField.Group>
          <NumberField.Decrement />
          <NumberField.Input />
          <NumberField.Increment />
        </NumberField.Group>
      </NumberField>
      <NumberField defaultValue={0}>
        <NumberField.Group>
          <NumberField.Decrement disabled />
          <NumberField.Input />
          <NumberField.Increment />
        </NumberField.Group>
      </NumberField>
      <NumberField defaultValue={0}>
        <NumberField.Group>
          <NumberField.Decrement />
          <NumberField.Input />
          <NumberField.Increment disabled />
        </NumberField.Group>
      </NumberField>
    </div>
  );
}
