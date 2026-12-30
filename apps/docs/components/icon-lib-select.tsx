import { Combobox } from "@rlzee/ui/components/ui/combobox";
import { ICON_LIBS } from "@rlzee/registry";

const iconLibList = Object.keys(ICON_LIBS);

type IconLibSelectProps = {
  value?: string;
  onValueChange?: (lib: string) => void;
  defaultValue?: string;
};

export function IconLibSelect({
  value,
  onValueChange,
  defaultValue,
}: IconLibSelectProps) {
  return (
    <Combobox
      items={iconLibList}
      value={value}
      onValueChange={(lib) => lib && onValueChange?.(lib)}
      defaultValue={defaultValue}
    >
      <Combobox.Field className="w-full" />

      <Combobox.Content
        positionerProps={{
          className: "z-60",
        }}
      >
        <Combobox.Empty>No lib found.</Combobox.Empty>
        <Combobox.List>
          {(item) => (
            <Combobox.Item key={item} value={item}>
              {item}
            </Combobox.Item>
          )}
        </Combobox.List>
      </Combobox.Content>
    </Combobox>
  );
}
