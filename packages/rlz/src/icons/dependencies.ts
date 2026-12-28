import { ICON_LIBS, type IconLib } from "./libs";

export function getIconLibraryDependency(iconLib: IconLib): string {
  return ICON_LIBS[iconLib].package;
}
