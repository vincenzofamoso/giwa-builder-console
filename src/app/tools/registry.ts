import TraceTool from "./TraceTool";
import EventsTool from "./EventsTool";
import AbiTool from "./AbiTool";
export const tools = [
  { id: "trace", name: "Visual call traces", Component: TraceTool },
  { id: "events", name: "Readable event logs", Component: EventsTool },
  { id: "abi", name: "Custom ABI decoder", Component: AbiTool },
];
