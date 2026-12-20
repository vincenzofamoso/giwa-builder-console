export default function CliTool() {
  return (
    <div className="tool-form">
      <p>
        Run read-only diagnostics from a clone with Node 22.12 or newer. Start
        the console server first. The command exits nonzero on failed
        diagnostics when --strict is used.
      </p>
      <pre className="tool-result">
        {"node bin/giwa-console.mjs network --strict\nnode bin/giwa-console.mjs transaction 0x" +
          "11".repeat(32) +
          " --strict"}
      </pre>
      <p>
        The repository includes a composite GitHub Action at{" "}
        <code>.github/actions/diagnose</code>. Configure a trusted console URL
        through its input. See the README for the full workflow example and
        exit-code semantics.
      </p>
      <a
        href="https://github.com/vincenzofamoso/giwa-builder-console#cli-and-github-actions"
        target="_blank"
        rel="noreferrer"
      >
        CLI and workflow documentation
      </a>
    </div>
  );
}
