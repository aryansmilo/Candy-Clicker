import { type Game, t } from "./state";
import "./confirmation.css";

// Native browser confirms cannot inherit game typography. Put a modal sibling
// next to the current panel so Escape dismisses only the question and the
// browser restores focus to the initiating control.
export function ask(g: Game, message: string): Promise<boolean> {
  const host = document.querySelector("#candy-clicker-game .game");
  if (!host || host.querySelector(".game-confirmation"))
    return Promise.resolve(false);

  const run = g.run;
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "panel narrow game-confirmation";
    dialog.setAttribute("role", "alertdialog");
    const question = document.createElement("div");
    question.id = "candy-clicker-question";
    question.textContent = message;
    dialog.setAttribute("aria-labelledby", question.id);

    const form = document.createElement("form");
    form.method = "dialog";
    for (const [value, label] of [
      ["cancel", t(g, "Cancel", "Cancelar")],
      ["confirm", t(g, "Confirm", "Confirmar")],
    ]) {
      const button = document.createElement("button");
      button.type = "submit";
      button.value = value;
      button.textContent = label;
      form.append(button);
    }
    dialog.append(question, form);
    dialog.onkeydown = (event) => {
      event.stopPropagation();
      if ((event.ctrlKey || event.metaKey) && /^[os]$/i.test(event.key))
        event.preventDefault();
    };
    dialog.onclose = () => {
      dialog.remove();
      // Never apply an old confirmation to a replacement save or new run.
      resolve(dialog.returnValue === "confirm" && run === g.run);
    };
    host.append(dialog);
    dialog.showModal();
  });
}
