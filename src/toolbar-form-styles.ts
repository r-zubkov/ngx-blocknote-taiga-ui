export const toolbarFormStyles = `
  form.toolbar-form,
  :host(.toolbar-form) {
    display: grid;
    gap: 0.25rem;
    padding: 0.25rem;
    inline-size: min(18rem, calc(100vw - 1rem));
    box-sizing: border-box;
  }

  .toolbar-form-field {
    display: grid;
  }

  .toolbar-form-field tui-textfield {
    grid-area: 1 / 1;
    --tui-background-base: transparent;
    --tui-background-neutral-1: transparent;
    --tui-border-normal: transparent;
    --tui-background-accent-1: transparent;
  }

  .toolbar-form-field input {
    padding-block: 0 0.25rem;
    padding-inline-start: 2rem;
  }

  .toolbar-form-field input::placeholder {
    font-size: 0.8125rem;
  }

  .toolbar-form-field > svg {
    grid-area: 1 / 1;
    align-self: center;
    justify-self: start;
    margin-inline-start: 0.5rem;
    z-index: 1;
    color: var(--tui-text-secondary);
    pointer-events: none;
  }

  .toolbar-form-submit {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    padding: 0;
    border: 0;
    clip-path: inset(50%);
    overflow: hidden;
  }
`;
