/* Counts describe only the documented archive. */
const Observatory = {
  decade(ship) {
    const match = /^(\d{4})(?:-|$)/.exec(ship.commissioned || "");
    return match ? String(Math.floor(Number(match[1]) / 10) * 10) : "";
  },
  group(ships, key, label) {
    const groups = new Map();
    for (const ship of ships) {
      const id = key(ship);
      const item = groups.get(id) || {id, label: label(ship), count: 0};
      item.count++;
      groups.set(id, item);
    }
    return [...groups.values()];
  },
  async init() {
    Components.mountLayout("");
    const nation = document.getElementById("obs-nation");
    const type = document.getElementById("obs-type");
    const results = document.getElementById("obs-results");
    Features.loading(results);
    try {
      const ships = await DataLoader.getShips();
      const fill = (select, groups) => groups.sort((a,b)=>a.label.localeCompare(b.label,"es")).forEach(g=>{const option=document.createElement('option');option.setAttribute('value',g.id);option.textContent=g.label;select.append(option);});
      fill(nation,this.group(ships,s=>s.nation,s=>s.nationName));
      fill(type,this.group(ships,s=>s.type,s=>s.typeName));
      const render = () => {
        const filtered = ships.filter(s=>(!nation.value||s.nation===nation.value)&&(!type.value||s.type===type.value));
        document.getElementById("obs-count").textContent = filtered.length+" de "+ships.length+" buques documentados";
        results.replaceChildren();
        if (!filtered.length) { results.textContent="No hay buques con esta combinación."; return; }
        const grid = document.createElement("div"); grid.className="observatory-grid";
        const specs=[
          ["Por nación",this.group(filtered,s=>s.nation,s=>s.nationName),"nacion"],
          ["Por tipo",this.group(filtered,s=>s.type,s=>s.typeName),"tipo"],
          ["Por década de entrada en servicio",this.group(filtered,s=>this.decade(s),s=>this.decade(s)||"Sin fecha"),""]
        ];
        for(const [title,groups,param] of specs) {
          const section=document.createElement("section");section.className="observatory-panel";
          const h=document.createElement("h2");h.textContent=title;section.append(h);
          groups.sort(param ? (a,b)=>b.count-a.count||a.label.localeCompare(b.label,"es") : (a,b)=>(a.id||"9999").localeCompare(b.id||"9999"));
          const max=Math.max(...groups.map(g=>g.count));
          for(const g of groups){
            const row=document.createElement("div");row.className="observatory-row";
            const label=document.createElement(param?"a":"span");label.textContent=g.label;
            if(param){const q=new URLSearchParams();if(nation.value)q.set("nacion",nation.value);if(type.value)q.set("tipo",type.value);q.set(param,g.id);label.href="buques.html?"+q.toString();}
            const count=document.createElement("strong");count.textContent=String(g.count);
            const bar=document.createElement("div");bar.className="observatory-track";bar.setAttribute("aria-hidden","true");
            const fill=document.createElement("span");fill.style.width=(100*g.count/max)+"%";bar.append(fill);
            row.append(label,count,bar);section.append(row);
          }
          grid.append(section);
        }
        results.append(grid);
        const link=document.createElement("a");link.className="btn btn-primary";const q=new URLSearchParams();if(nation.value)q.set("nacion",nation.value);if(type.value)q.set("tipo",type.value);link.href="buques.html?"+(q.toString()||"todos=1");link.textContent="Explorar esta selección en el catálogo";results.append(link);
      };
      nation.addEventListener("change",render);type.addEventListener("change",render);
      document.getElementById("obs-reset").addEventListener("click",()=>{nation.value="";type.value="";render();});
      render();
    } catch (error) { Features.error(results,"No se pudieron cargar los datos del observatorio."); }
  }
};
document.addEventListener("DOMContentLoaded",()=>Observatory.init());
