import { decodeEvents } from "../../shared/events";
import { Result, type ToolProps } from "./ui";
export default function EventsTool({ transaction, abi }: ToolProps) {
  return (
    <>
      <p>
        Inspect a transaction first. Load a custom ABI in the decoder to
        recognize additional events. Raw amounts have no assumed decimals;
        standard layouts do not establish token identity.
      </p>
      <p>
        {Math.min(transaction?.logs?.length || 0, 1000)} logs displayed
        {transaction?.logs?.length > 1000
          ? "; additional logs remain in the original transaction report"
          : ""}
        .
      </p>
      <Result value={decodeEvents(transaction?.logs || [], abi)} />
    </>
  );
}
