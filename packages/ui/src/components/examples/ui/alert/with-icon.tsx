import { Alert } from "@rlzee/ui/components/ui/alert";
import { Info } from "lucide-react";

export default function Example() {
  return (
    <Alert className="max-w-lg">
      <Info />
      <Alert.Title>Notice</Alert.Title>
      <Alert.Description>
        This is a default alert used to display general information.
      </Alert.Description>
    </Alert>
  );
}
