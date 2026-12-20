"use client";

import type { FormEvent } from "react";
import { removeCustomDomain } from "./actions";

type Props = {
  domainId: string;
  hostname: string;
  verificationHostname: string;
  verificationToken: string;
};

export default function DomainCardActions({
  domainId,
  hostname,
  verificationHostname,
  verificationToken,
}: Props) {
  function confirmRemoval(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Remove "${hostname}"? It will stop resolving to this website.`)) {
      event.preventDefault();
    }
  }

  async function copyText(value: string) {
    await navigator.clipboard.writeText(value);
  }

  return (
    <div className="domain-card-tools">
      <button type="button" className="btn btn-ghost" onClick={() => copyText(verificationHostname)}>
        Copy hostname
      </button>
      {verificationToken && (
        <button type="button" className="btn btn-ghost" onClick={() => copyText(verificationToken)}>
          Copy TXT value
        </button>
      )}
      <form action={removeCustomDomain} onSubmit={confirmRemoval}>
        <input type="hidden" name="domainId" value={domainId} />
        <button className="btn btn-danger" type="submit">Remove</button>
      </form>
    </div>
  );
}
