import { App } from "@modelcontextprotocol/ext-apps";

const app = new App({
  name: "KompetenceKompasset",
  version: "1.0.0"
});

const container = document.getElementById("competencies");
const approveButton = document.getElementById("approve");
const rejectButton = document.getElementById("reject");
const status = document.getElementById("status");

let competencies = [];

rejectButton.addEventListener("click", async () => {

  approveButton.disabled = true;
  rejectButton.disabled = true;

  status.textContent = "Sender afvisningen til agenten...";

  try {
    await app.sendMessage({
      role: "user",
      content: [
        {
          type: "text",
          text: JSON.stringify({
            action: "reject_competencies",
            competencies: []
          })
        }
      ]
    });

    status.textContent = "Forslagene er afvist.";

  } catch (error) {
    status.textContent = "Kunne ikke sende afvisningen.";

    approveButton.disabled = false;
    rejectButton.disabled = false;

    console.error(error);
  }
});

function showCompetencies(items) {
  competencies = items;

  container.replaceChildren();

  if (items.length === 0) {
    status.textContent = "Ingen kompetencer modtaget.";
    approveButton.disabled = true;
    return;
  }

  approveButton.disabled = false;
  status.textContent = "";

  items.forEach((competency, index) => {
    const row = document.createElement("div");
    row.className = "competency";

    const label = document.createElement("label");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = String(index);
    checkbox.checked = true;

    const text = document.createElement("span");
    text.textContent = competency;

    label.append(checkbox, text);
    row.appendChild(label);
    container.appendChild(row);
  });
}

function extractCompetencies(result) {
  if (Array.isArray(result?.structuredContent?.competencies)) {
    return result.structuredContent.competencies;
  }

  const text = result?.content?.find(
    item => item.type === "text"
  )?.text;

  if (!text) return [];

  try {
    const data = JSON.parse(text);
    return Array.isArray(data.competencies)
      ? data.competencies
      : [];
  } catch {
    return [];
  }
}

app.ontoolresult = (result) => {
  const items = extractCompetencies(result);

  showCompetencies(
    items.filter(item => typeof item === "string")
  );
};

approveButton.addEventListener("click", async () => {
  const selected = Array.from(
    container.querySelectorAll("input:checked")
  ).map(input => competencies[Number(input.value)]);

  if (selected.length === 0) {
    status.textContent = "Vælg mindst én kompetence.";
    return;
  }
  
  approveButton.disabled = true;
  rejectButton.disabled = true;
  
  status.textContent = "Sender valget til agenten...";
  try {
    await app.sendMessage({
      role: "user",
      content: [
        {
          type: "text",
          text: JSON.stringify({
            action: "approve_competencies",
            competencies: selected
          })
        }
      ]
    });

    status.textContent = "Valget er sendt til agenten.";
  } catch (error) {
  status.textContent = "Kunne ikke sende valget.";

  approveButton.disabled = false;
  rejectButton.disabled = false;

  console.error(error);
}
});

showCompetencies([]);

app.connect().catch(error => {
  status.textContent = "Kunne ikke oprette forbindelse til MCP Apps.";
  console.error(error);
});
