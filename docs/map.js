document.querySelector("#map-summary").textContent = new Set(places.flatMap(p=>p.ids)).size + " recordings across " + places.length + " places. Tap a group to zoom in, then choose a pin. Locations are approximate and based on video titles.";
document.querySelector("#archive-heading").textContent = "Browse all " + Object.keys(archive).length + " uploads";
const map = L.map('map', {minZoom:4, maxZoom:13, scrollWheelZoom:false});
L.geoJSON(coastlines, {interactive:false, style:{color:'#61838c',weight:1,fillColor:'#31464e',fillOpacity:1},attribution:'Map: Natural Earth'}).addTo(map);
const detailPane = map.createPane('streetDetail');
detailPane.style.zIndex = 420;
detailPane.style.pointerEvents = 'none';
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  pane:'streetDetail', minZoom:8, maxZoom:13,
  attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
}).addTo(map);
const select = document.querySelector('#location');
const points = places.map(place => [place.lat, place.lon]);
const bounds = L.latLngBounds(points);
function overview() { map.fitBounds(bounds,{padding:[28,28]}); }
function pinIcon(active) {
  return L.divIcon({className:active?'pin active':'pin',iconSize:[36,36],iconAnchor:[18,18]});
}
const clusters = L.markerClusterGroup({
  maxClusterRadius:32, disableClusteringAtZoom:12,showCoverageOnHover:false,
  iconCreateFunction:group=>L.divIcon({className:'cluster', html:String(group.getChildCount()),iconSize:[36,36]})
}).addTo(map);
const recordingChoice = document.querySelector('#recording-choice');
function showRecording(id) {
  document.querySelector('#recording').textContent=archive[id];
  document.querySelector('#thumb').src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';
  document.querySelector('#watch').href='https://www.youtube.com/watch?v='+id;
}
recordingChoice.onchange=()=>showRecording(recordingChoice.value);
const markers = places.map((place,index) => {
  select.add(new Option(place.name + " (" + place.ids.length + ")", index));
  return L.marker(points[index], {icon:pinIcon(false),title:place.name,alt:place.name})
    .bindTooltip(place.name).addTo(clusters).on('click', () => choose(index,true));
});
function choose(index, focus) {
  const place=places[index];
  select.value=String(index);
  markers.forEach((marker,i)=>marker.setIcon(pinIcon(i===index)).setZIndexOffset(i===index?100:0));
  if(focus){map.setView(points[index],Math.max(12,map.getZoom()),{animate:false});markers[index].openTooltip();}
  recordingChoice.replaceChildren(...place.ids.map((id,n)=>new Option((n+1)+'. '+archive[id],id)));
  showRecording(place.ids[0]);
}
select.onchange=()=>choose(Number(select.value),true);
document.querySelector('#reset').onclick=()=>{markers.forEach(marker=>marker.closeTooltip());overview();};
overview();
choose(Math.max(0,places.findIndex(p=>p.name==='Hampden Park')),false);
const placeNames=new Map();
for(const p of places) for(const id of p.ids){
  if(!placeNames.has(id)) placeNames.set(id,[]);
  placeNames.get(id).push(p.name);
}
const search=document.querySelector('#archive-search');
const unmapped=document.querySelector('#unmapped');
const more=document.querySelector('#more');
let limit=24;
function listUploads(){
  const query=search.value.trim().toLowerCase();
  const matches=Object.entries(archive).filter(([id,title])=>{
    const names=placeNames.get(id)||[];
    return (!unmapped.checked||!names.length) && (title+' '+names.join(' ')).toLowerCase().includes(query);
  });
  const rows=matches.slice(0,limit).map(([id,title])=>{
    const item=document.createElement('li'), link=document.createElement('a'), location=document.createElement('small');
    link.href='https://www.youtube.com/watch?v='+id;
    link.textContent=title;
    location.textContent=(placeNames.get(id)||['Location pending']).join(' · ');
    item.append(link,location);
    return item;
  });
  document.querySelector('#archive-list').replaceChildren(...rows);
  document.querySelector('#archive-status').textContent=matches.length ? 'Showing '+rows.length+' of '+matches.length+' uploads' : 'No matching uploads';
  more.hidden=rows.length===matches.length;
}
for(const [input,event] of [[search,'input'],[unmapped,'change']]) input.addEventListener(event,()=>{limit=24;listUploads()});
more.onclick=()=>{limit+=24;listUploads()};
listUploads();
