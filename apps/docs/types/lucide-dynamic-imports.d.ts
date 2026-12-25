declare module "lucide-react/dynamicIconImports.mjs" {
  const dynamicIconImports: Record<
    string,
    () => Promise<{
      default: import("react").ComponentType<Record<string, unknown>>;
    }>
  >;
  export default dynamicIconImports;
}
