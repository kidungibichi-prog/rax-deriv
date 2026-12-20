"use client";

import type { FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { deleteProject, publishProject, unpublishProject, updateProject } from "./actions";

type ProjectActionsProps = {
  projectId: string;
  projectName: string;
  projectDescription: string;
  projectSlug: string;
  publicationStatus: "Draft" | "Publishing" | "Published" | "Failed" | "Unpublished";
  publishedUrl: string;
  publishedAt: string | null;
  publishError: string | null;
};

function PublishButton({ published }: { published: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary" type="submit" disabled={pending}>
      {pending ? "Publishing…" : published ? "Republish" : "Publish"}
    </button>
  );
}

export default function ProjectActions({
  projectId,
  projectName,
  projectDescription,
  projectSlug,
  publicationStatus,
  publishedUrl,
  publishedAt,
  publishError,
}: ProjectActionsProps) {
  function confirmDelete(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Delete "${projectName}"? This cannot be undone and will remove its saved configuration.`)) {
      event.preventDefault();
    }
  }

  function confirmPublish(event: FormEvent<HTMLFormElement>) {
    const action = publicationStatus === "Published" ? "Republish" : "Publish";
    if (!window.confirm(`${action} "${projectName}" as a public website?`)) {
      event.preventDefault();
    }
  }

  function confirmUnpublish(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Unpublish "${projectName}"? It will immediately return 404 to public visitors.`)) {
      event.preventDefault();
    }
  }

  async function copyPublicUrl() {
    const origin = window.location.origin;
    await navigator.clipboard.writeText(`${origin}${publishedUrl}`);
  }

  return (
    <div className="project-actions">
      <details className="publication-actions">
        <summary className="btn btn-ghost">Publish</summary>
        <div className="publication-panel">
          <div className="publication-heading">
            <strong>Publication</strong>
            <span className={`status ${publicationStatus !== "Published" ? "draft" : ""}`}>{publicationStatus}</span>
          </div>
          {publishedAt && <small>Last published {new Date(publishedAt).toLocaleString()}</small>}
          {publishError && <p className="publication-error" role="alert">{publishError}</p>}
          {publishedUrl && publicationStatus === "Published" && (
            <div className="publication-url">
              <a href={publishedUrl} target="_blank" rel="noopener noreferrer">{projectSlug}</a>
              <button type="button" className="btn btn-ghost" onClick={copyPublicUrl}>Copy URL</button>
            </div>
          )}
          <form action={publishProject} onSubmit={confirmPublish}>
            <input type="hidden" name="projectId" value={projectId} />
            <PublishButton published={publicationStatus === "Published"} />
          </form>
          {publicationStatus === "Published" && (
            <form action={unpublishProject} onSubmit={confirmUnpublish}>
              <input type="hidden" name="projectId" value={projectId} />
              <button className="btn btn-danger" type="submit">Unpublish</button>
            </form>
          )}
        </div>
      </details>
      <details className="project-edit">
        <summary className="btn btn-ghost">Edit</summary>
        <form action={updateProject} className="project-edit-form">
          <input type="hidden" name="projectId" value={projectId} />
          <label>
            Project name
            <input name="name" defaultValue={projectName} minLength={2} maxLength={60} required />
          </label>
          <label>
            Description
            <textarea name="description" defaultValue={projectDescription} maxLength={500} rows={3} />
          </label>
          <button className="btn btn-primary" type="submit">Save</button>
        </form>
      </details>
      <form action={deleteProject} onSubmit={confirmDelete}>
        <input type="hidden" name="projectId" value={projectId} />
        <button className="btn btn-danger" type="submit">Delete</button>
      </form>
    </div>
  );
}
