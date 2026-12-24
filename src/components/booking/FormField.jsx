"use client";

export function Input({ label, className = "", ...props }) {
  return (
    <label className={className || "block"}>
      {label && <span className="block mb-1 font-medium">{label}</span>}
      <input
        {...props}
        className={props.className || "w-full rounded border p-2"}
      />
    </label>
  );
}

export function Select({ label, options = [], children, className = "", ...props }) {
  return (
    <label className={className || "block"}>
      {label && <span className="block mb-1 font-medium">{label}</span>}
      <select {...props} className={props.className || "w-full rounded border p-2"}>
        {children ||
          options.map((option) => {
            const value = typeof option === "string" ? option : option.value;
            const text = typeof option === "string" ? option : option.label;
            return (
              <option key={value} value={value}>
                {text}
              </option>
            );
          })}
      </select>
    </label>
  );
}
