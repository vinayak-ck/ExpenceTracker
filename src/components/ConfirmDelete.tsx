"use client";

export default function ConfirmDelete({
  action,
  id,
  message,
  label = "Delete",
}: {
  action: (formData: FormData) => void | Promise<void>;
  id: string;
  message: string;
  label?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="rounded-lg border border-red-300 px-2.5 py-1 text-sm text-red-600">
        {label}
      </button>
    </form>
  );
}