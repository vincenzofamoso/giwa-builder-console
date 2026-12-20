import DojangTool from "./DojangTool";
import CliTool from "./CliTool";
import RedactionTool from "./RedactionTool";
import CompareTool from "./CompareTool";
import OfflineTool from "./OfflineTool";
import WorkspaceTool from "./WorkspaceTool";
import BulkTool from "./BulkTool";
import HealthTool from "./HealthTool";
import ProvidersTool from "./ProvidersTool";
import TimingTool from "./TimingTool";
import TimelineTool from "./TimelineTool";
import FeesTool from "./FeesTool";
import AllowanceTool from "./AllowanceTool";
import ProxyTool from "./ProxyTool";
import ReadTool from "./ReadTool";
import StateTool from "./StateTool";
import SimulationTool from "./SimulationTool";
import TraceTool from "./TraceTool";
import EventsTool from "./EventsTool";
import AbiTool from "./AbiTool";
export const tools = [
  { id: "dojang", name: "Dojang attestation inspector", Component: DojangTool },
  { id: "cli", name: "CLI and GitHub Action", Component: CliTool },
  {
    id: "redact",
    name: "Privacy-aware report builder",
    Component: RedactionTool,
  },
  { id: "compare", name: "Report comparison", Component: CompareTool },
  { id: "offline", name: "Offline report viewer", Component: OfflineTool },
  { id: "workspaces", name: "Saved workspaces", Component: WorkspaceTool },
  { id: "bulk", name: "Bulk transaction inspector", Component: BulkTool },
  { id: "health", name: "RPC health history", Component: HealthTool },
  { id: "providers", name: "RPC comparison", Component: ProvidersTool },
  { id: "timing", name: "Flashblocks timing dashboard", Component: TimingTool },
  {
    id: "timeline",
    name: "Live transaction timeline",
    Component: TimelineTool,
  },
  { id: "fees", name: "Fee breakdown", Component: FeesTool },
  { id: "allowance", name: "Allowance checker", Component: AllowanceTool },
  { id: "proxy", name: "Proxy inspector", Component: ProxyTool },
  { id: "read", name: "Contract reader", Component: ReadTool },
  { id: "state", name: "State-change viewer", Component: StateTool },
  { id: "simulate", name: "Transaction simulator", Component: SimulationTool },
  { id: "trace", name: "Visual call traces", Component: TraceTool },
  { id: "events", name: "Readable event logs", Component: EventsTool },
  { id: "abi", name: "Custom ABI decoder", Component: AbiTool },
].reverse();
