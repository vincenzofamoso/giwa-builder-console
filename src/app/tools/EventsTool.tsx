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
      <Result value={decodeEvents(transaction?.logs || [], abi)} />
    </>
  );
}
