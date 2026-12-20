import { offlineMode } from "../shared/reports";
import { useState } from "react";
import type { Abi } from "viem";
import { tools } from "./tools/registry";
export default function Workbench({
  transaction,
  network,
  onImportReport,
}: {
  onImportReport?: (report: any) => void;
  transaction: any;
  network: any;
}) {
  const [selected, setSelected] = useState(offlineMode() ? "offline" : "abi"),
    [abi, setAbi] = useState<Abi>([]);
  const Tool = (tools.find((t) => t.id === selected) || tools[0]).Component;
  return (
    <section className="panel workbench" id="tools">
      <div className="panel-head">
        <h2>Builder tools</h2>
        <span>GIWA Sepolia · Read-only</span>
      </div>
      <div className="panel-body">
        <label className="field">
          Choose a tool
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            {tools.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <Tool
          key={selected}
          onImportReport={onImportReport}
          transaction={transaction}
          network={network}
          abi={abi}
          setAbi={setAbi}
        />
      </div>
    </section>
  );
}
