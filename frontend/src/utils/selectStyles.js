export const selectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: 44,
    borderRadius: 6,
    borderColor: state.isFocused ? "rgba(10, 92, 54, 0.65)" : "#d9dfda",
    backgroundColor: state.isDisabled ? "#f7f9f7" : "#ffffff",
    boxShadow: state.isFocused ? "0 0 0 3px rgba(10, 92, 54, 0.08)" : "none",
    transition: "border-color 150ms ease, box-shadow 150ms ease",
    "&:hover": {
      borderColor: state.isFocused ? "rgba(10, 92, 54, 0.65)" : "#bcc8bf",
    },
  }),
  valueContainer: (base) => ({
    ...base,
    padding: "2px 12px",
  }),
  input: (base) => ({
    ...base,
    color: "#12261c",
  }),
  singleValue: (base) => ({
    ...base,
    color: "#12261c",
    fontSize: 14,
  }),
  placeholder: (base) => ({
    ...base,
    color: "#94a3b8",
    fontSize: 14,
  }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base, state) => ({
    ...base,
    padding: 10,
    color: state.isFocused ? "#0a5c36" : "#94a3b8",
    "&:hover": { color: "#0a5c36" },
  }),
  clearIndicator: (base) => ({
    ...base,
    color: "#94a3b8",
    "&:hover": { color: "#b91c1c" },
  }),
  menu: (base) => ({
    ...base,
    zIndex: 50,
    overflow: "hidden",
    border: "1px solid #dfe4df",
    borderRadius: 6,
    boxShadow: "0 18px 45px -24px rgba(18, 38, 28, 0.45)",
  }),
  menuList: (base) => ({
    ...base,
    padding: 4,
  }),
  option: (base, state) => ({
    ...base,
    borderRadius: 4,
    backgroundColor: state.isSelected
      ? "#0a5c36"
      : state.isFocused
        ? "#f1f5f2"
        : "#ffffff",
    color: state.isSelected ? "#ffffff" : "#334155",
    cursor: "pointer",
    fontSize: 14,
    padding: "9px 10px",
    ":active": {
      backgroundColor: state.isSelected ? "#0a5c36" : "#e7efe9",
    },
  }),
  multiValue: (base) => ({
    ...base,
    borderRadius: 4,
    backgroundColor: "#eaf2ec",
  }),
  multiValueLabel: (base) => ({
    ...base,
    color: "#0a5c36",
    fontSize: 12,
    fontWeight: 600,
  }),
  multiValueRemove: (base) => ({
    ...base,
    color: "#0a5c36",
    ":hover": {
      backgroundColor: "#dce9df",
      color: "#06432a",
    },
  }),
};
