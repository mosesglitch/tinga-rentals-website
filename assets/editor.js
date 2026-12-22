// Standalone catalogue builder. Only the local file chosen by the owner can be updated.
(() => {
  const get = id => document.getElementById(id);
  const form = get("listing");
  const fields = form.elements;
  const machines = window.TINGA_MACHINES;
  const status = get("status");
  const photo = get("image");
  const save = get("save");
  let editing = null, changed = false, hasDraft = false;
  let original = JSON.stringify(machines);
  if (!Array.isArray(machines)) {
    status.textContent = "Cannot read assets/machines.js. Restore that file and reopen this editor.";
    form.inert = true;
    save.disabled = get("download").disabled = true;
    return;
  }
  const reset = () => {
    editing = null;
    form.reset();
    fields.picture.required = true;
    photo.hidden = true;
    photo.removeAttribute("src");
    get("heading").textContent = "Add a machine";
    get("add").textContent = "Add to catalogue";
    hasDraft = false;
  };
  function edit(m) {
    if (hasDraft && !confirm("Discard your current form changes?")) return;
    reset();
    editing = m;
    for (const key of ["model", "condition", "location", "details"]) fields[key].value = m[key] || "";
    fields.price.value = (m.price || "").replace(/\D/g, "");
    fields.picture.required = false;
    photo.src = m.photo;
    photo.hidden = false;
    get("heading").textContent = "Edit machine";
    get("add").textContent = "Update listing";
    fields.model.focus();
  }
  function render() {
    const rows = get("rows");
    rows.replaceChildren();
    if (!machines.length) rows.textContent = "No listings yet. Visitors can still request quotes by category.";
    for (const m of machines) {
      const row = document.createElement("div");
      row.className = "row";
      const img = new Image();
      img.src = m.photo;
      img.alt = "";
      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = m.model;
      const description = document.createElement("p");
      description.textContent = [m.condition, m.location, m.price || "Price on request"].join(" · ");
      const update = document.createElement("button");
      update.textContent = "Edit";
      update.onclick = () => edit(m);
      const remove = document.createElement("button");
      remove.textContent = "Remove";
      remove.onclick = () => {
        if (!confirm("Remove " + m.model + " from the catalogue?")) return;
        if (editing === m) reset();
        machines.splice(machines.indexOf(m), 1);
        changed = true;
        render();
      };
      info.append(title, description, update, remove);
      row.append(img, info);
      rows.append(row);
    }
    status.textContent = changed ? "Changes pending. Save or download your catalogue." : "";
  }
  // Store a smaller copy with each listing so only a single file needs publishing.
  fields.picture.onchange = async () => {
    const file = fields.picture.files[0];
    if (!file) {
      photo.hidden = !editing;
      if (editing) photo.src = editing.photo;
      return;
    }
    get("add").disabled = true;
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(bitmap.width * scale));
      c.height = Math.max(1, Math.round(bitmap.height * scale));
      c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
      bitmap.close();
      if (fields.picture.files[0] !== file) return;
      photo.src = c.toDataURL("image/webp", .85);
      photo.hidden = false;
    } catch {
      fields.picture.value = "";
      alert("Choose a readable JPEG, PNG or WebP photo.");
    } finally {
      get("add").disabled = false;
    }
  };
  form.oninput = () => { hasDraft = true; };
  form.onsubmit = e => {
    e.preventDefault();
    const m = {
      model: fields.model.value.trim(), condition: fields.condition.value,
      location: fields.location.value.trim(), details: fields.details.value.trim(),
      price: fields.price.value ? "KSh " + Number(fields.price.value).toLocaleString("en-KE") : "",
      photo: photo.src
    };
    if (!m.model || !m.location) return alert("Please enter a model and location.");
    if (editing) machines[machines.indexOf(editing)] = m;
    else machines.unshift(m);
    changed = true;
    reset();
    render();
    status.scrollIntoView({block:"nearest"});
  };
  get("cancel").onclick = reset;
  const serialize = () => "window.TINGA_MACHINES = " + JSON.stringify(machines, null, 2) + ";\n";
  const ready = () => {
    if (!hasDraft) return true;
    status.textContent = "Add or update the machine in the form first, or clear the form.";
    return false;
  };
  if (!window.showOpenFilePicker) save.hidden = true;
  save.onclick = async () => {
    if (!ready()) return;
    try {
      const [handle] = await window.showOpenFilePicker();
      const file = await handle.getFile();
      const text = await file.text();
      const match = text.match(/^(?:\/\/[^\n]*\n)*\s*window\.TINGA_MACHINES\s*=\s*(\[[\s\S]*\]);?\s*$/);
      if (file.name !== "machines.js" || !match || JSON.stringify(JSON.parse(match[1])) !== original) {
        status.textContent = "Choose the original assets/machines.js. If the file has changed, reload before editing.";
        return;
      }
      const data = serialize();
      const writer = await handle.createWritable();
      await writer.write(data);
      await writer.close();
      original = JSON.stringify(machines);
      changed = false;
      status.textContent = "Saved. Refresh the local sales page to see your listings.";
    } catch (error) {
      if (error.name !== "AbortError") status.textContent = "Direct save unavailable. Download the file and replace assets/machines.js.";
    }
  };
  get("download").onclick = () => {
    if (!ready()) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([serialize()], {type:"application/octet-stream"}));
    a.download = "machines.js";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    status.textContent = "Replace assets/machines.js with your downloaded file, then refresh the sales page.";
  };
  window.addEventListener("beforeunload", e => {
    if (changed || hasDraft) { e.preventDefault(); e.returnValue = true; }
  });
  render();
})();
