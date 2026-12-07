const geography = window.ericaGeography;
const geoParks = new Map(geography.parks.map(park=>[park.id,park]));
const overview = [[37.285,126.8175],[37.319,126.8538]];
const railLines=new Map(window.railMap.lines.map(line=>[line.id,line]));
const roadGrades={trunk:'간선도로',primary:'주요 간선도로',secondary:'보조 간선도로',tertiary:'지역 연결도로',primary_link:'주요도로 연결로',secondary_link:'보조도로 연결로',tertiary_link:'지역도로 연결로'};
const campusPlace = {
  id:'campus', name:'한양대학교 ERICA', kind:'university', at:[37.29667,126.83559],
  aliases:['汉阳大学','汉阳大学ERICA校区','汉阳大学ERICA','Hanyang University','한양대','에리카'],
  address:'경기도 안산시 상록구 한양대학로 55',
};
const searchIndex = [
  ...window.railMap.stations.map(station=>({...station,aliases:[station.name.slice(0,-1)]})),
  ...geography.parks.map(park=>({...park,kind:'park'})), campusPlace, ...geography.poi,
];
const categories = {
  rail:'전철역', shop:'상점', restaurant:'음식점', cafe:'카페', fast_food:'패스트푸드', school:'학교',
  university:'대학교', park:'공원', pharmacy:'약국', bank:'은행', library:'도서관',
  post_office:'우체국', hospital:'병원', clinic:'의원', fuel:'주유소', museum:'박물관', building:'건물',
};
const normalized = value=>value.normalize('NFKC').toLowerCase().replace(/[\s·・.,-]/g,'');
const queryAliases = {'咖啡厅':'cafe','咖啡馆':'cafe','咖啡店':'cafe','便利店':'shop','餐厅':'restaurant','药店':'pharmacy'};
function searchPlaces(query) {
  const needle=normalized(query);
  const category=queryAliases[needle];
  return searchIndex.map(place=>{
    const names=[place.name,...place.aliases].map(normalized);
    const label=normalized(categories[place.kind]||'');
    const rank=names.includes(needle)?0:names.some(n=>n.startsWith(needle))?1:
      names.some(n=>n.includes(needle))?2:category===place.kind||label===needle?3:4;
    return {place,rank};
  }).filter(result=>result.rank<4)
    .sort((a,b)=>a.rank-b.rank)
    .filter(({place},index,items)=>items.findIndex(({place:first})=>first.name===place.name &&
      Math.abs(first.at[0]-place.at[0])<.00015 && Math.abs(first.at[1]-place.at[1])<.00015)===index)
    .slice(0,12);
}

function PlaceSearch({onChoose}) {
  const [query,setQuery]=React.useState('');
  const [results,setResults]=React.useState(null);
  const [message,setMessage]=React.useState('');
  function submit(event) {
    event.preventDefault();
    if(!query.trim()) {
      setResults(null);
      setMessage('공원이나 상점 이름을 입력하세요.');
      return;
    }
    const matches=searchPlaces(query);
    if(matches.length===1 || (matches[0]?.rank===0 && matches[1]?.rank!==0)) {
      onChoose(matches[0].place);
      setResults(null);
      setMessage(matches[0].place.name+' 위치를 표시했습니다.');
    } else {
      setResults(matches.length?matches:null);
      setMessage(matches.length?'검색 결과에서 장소를 선택하세요.':'등록된 지도에서 장소를 찾지 못했습니다.');
    }
  }
  return h('div',{className:'place-search'},
    h('form',{role:'search',onSubmit:submit},
      h('input',{type:'search',value:query,'aria-label':'공원, 상점, 학교 검색',placeholder:'공원·상점·학교 검색',
        onChange:event=>{setQuery(event.target.value);setResults(null);setMessage('');}}),
      h('button',{type:'submit'},'검색')),
    h('p',{className:message?'search-status':'screen-reader',role:'status'},message),
    results && h('ul',{className:'search-results'},...results.map(({place})=>h('li',{key:place.id},
      h('button',{type:'button',onClick:()=>{onChoose(place);setResults(null);setMessage(place.name+' 위치를 표시했습니다.');}},
        h('strong',null,place.name),h('small',null,place.address||categories[place.kind]||'장소'))
    )))
  );
}

const commercialKinds=new Set(['shop','restaurant','cafe','fast_food','pharmacy','bank','fuel']);
const iconPaths={
  shop:'M3 10l2-5h14l2 5M3 10v2a2 2 0 004 0 2 2 0 004 0 2 2 0 004 0 2 2 0 004 0v-2M5 14v6h14v-6M10 20v-4h4v4',
  convenience:'M4 5h16v15H4zM7 9h10m-7 11v-6h4v6',
  supermarket:'M3 5h3l2 9h10l3-6H7m2 11h.1m8 0h.1',
  restaurant:'M5 3v6a3 3 0 006 0V3M8 3v18m10-18c-2 3-3 5-3 9h4m0-9v18',
  cafe:'M4 7h13v5a5 5 0 01-5 5H9a5 5 0 01-5-5zm13 1h2a2 2 0 010 4h-2M3 20h16',
  fast_food:'M4 10a8 6 0 0116 0H4zm0 4h16m-15 3h14v2H5z',
  bakery:'M4 15l1-5 5-5 5-1 5 3v5l-5 6-5 2-5-1zM8 10l3 2m1-6 3 2m-3 8 3 1',
  clothes:'M4 6l5-3a3 3 0 006 0l5 3 2 4-4 2v8H6v-8l-4-2z',
  hairdresser:'M4 5l16 15M20 5L9 15M5 15a3 3 0 100 6 3 3 0 000-6zm14 0a3 3 0 100 6 3 3 0 000-6z',
  pharmacy:'M9 4h6v5h5v6h-5v5H9v-5H4V9h5z',
  bank:'M3 8l9-5 9 5v2H3zm3 4v6m6-6v6m6-6v6M3 21h18',
  fuel:'M4 21V4h10v17M6 7h6v5H6m8 1h2l2 3v3a2 2 0 004 0v-7l-3-4',
  school:'M3 9l9-5 9 5-9 5zm4 3v5c3 3 7 3 10 0v-5m4-3v7',
  library:'M3 5h5c2 0 4 1 4 3 0-2 2-3 4-3h5v14h-5c-2 0-4 1-4 2-1-1-2-2-4-2H3z M12 8v13',
  post_office:'M3 5h18v14H3zM3 6l9 8 9-8',
  museum:'M3 8l9-5 9 5zM5 11v7m7-7v7m7-7v7M3 21h18',
  hospital:'M4 4h16v16H4zM12 7v10M7 12h10',
  building:'M5 21V4h14v17M8 8h2m4 0h2M8 12h2m4 0h2M8 16h2m4 0h2',
  river:'M2 7q3-4 6 0t8 0 6 0M2 12q3-4 6 0t8 0 6 0M2 17q3-4 6 0t8 0 6 0',
  rail:'M6 4h12v13H6zm0 7h12m-9 8-3 3m9-3 3 3M9 14h.1m6 0h.1',
  park:'M12 3l5 6h-2l4 5h-5v5h-4v-5H5l4-5H7zM4 21h16',
};
function placeIcon(place) {
  if(commercialKinds.has(place.kind))return place.shopType||place.kind;
  if(place.kind==='university')return 'school';
  if(place.kind==='clinic')return 'hospital';
  return iconPaths[place.kind]?place.kind:'building';
}
function mapIcon(kind) {
  const ns='http://www.w3.org/2000/svg';
  const icon=document.createElementNS(ns,'svg');
  icon.setAttribute('viewBox','0 0 24 24');
  icon.setAttribute('class','place-kind-icon place-kind-'+kind);
  icon.setAttribute('aria-hidden','true');
  const path=document.createElementNS(ns,'path');
  path.setAttribute('d',iconPaths[kind]);
  icon.append(path);
  return icon;
}
function makeLabel(name, detail, className, iconKind) {
  const box=document.createElement('span');
  box.className=className;
  box.append(document.createTextNode(name));
  if(detail){
    const small=document.createElement('small');
    small.textContent=detail;
    box.append(small);
  }
  if(iconKind)box.append(mapIcon(iconKind));
  return box;
}

function GeographicMap({place,onChoose,onClose}) {
  const frame=React.useRef(null);
  const instance=React.useRef(null);
  const handlers=React.useRef(null);
  handlers.current={onChoose,onClose};
  React.useEffect(()=>{
    const map=L.map(frame.current,{minZoom:13,maxZoom:19,preferCanvas:true,zoomAnimation:false,fadeAnimation:false,
      maxBounds:[[37.277,126.802],[37.326,126.865]],zoomControl:false});
    L.control.zoom({position:'bottomright'}).addTo(map);
    L.control.scale({position:'bottomleft',imperial:false}).addTo(map);
    map.attributionControl.setPrefix(false);
    map.attributionControl.addAttribution('<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>');
    const polygon=(shapes,style)=>L.polygon(shapes,{interactive:false,stroke:false,...style}).addTo(map);
    polygon(geography.green,{fillColor:'#d7e7c9',fillOpacity:.88});
    polygon(geography.water,{fillColor:'#a8cfde',fillOpacity:1});
    L.polyline(geography.streams,{color:'#9fb8bd',weight:2.5,opacity:.82,interactive:false}).addTo(map);
    for(const river of window.streetMap.rivers){
      L.polyline(river.path,{color:'#8aaab4',weight:3,opacity:.86,interactive:false}).addTo(map);
    }
    polygon(geography.buildings,{fillColor:'#cfc6b8',fillOpacity:.54});
    const major=new Set(['primary','secondary','tertiary','trunk','primary_link','secondary_link','tertiary_link']);
    const foot=new Set(['footway','steps','path','cycleway','pedestrian','track']);
    const roads=category=>geography.roads.filter(([kind])=>category(kind)).map(([,points])=>points);
    const local=roads(kind=>!major.has(kind)&&!foot.has(kind));
    const main=roads(kind=>major.has(kind));
    const paths=roads(kind=>foot.has(kind));
    const paintRoad=(lines,color,weight)=>L.polyline(lines,{color,weight,opacity:1,interactive:false}).addTo(map);
    const localEdge=paintRoad(local,'#ddd5c8',3.4);
    const mainEdge=paintRoad(main,'#d7c595',6);
    const localFill=paintRoad(local,'#fffdf9',2.6);
    const mainFill=paintRoad(main,'#fff0bd',4.5);
    const footLine=paintRoad(paths,'#faf8f1',1.2);
    for(const road of window.streetMap.roads){
      L.polyline(road.paths,{weight:12,opacity:0.01,bubblingMouseEvents:false})
        .on('click',event=>handlers.current.onChoose({...road,at:event.latlng})).addTo(map);
    }
    const campus=L.polygon(geography.campus,{color:'#537d93',weight:2,fillColor:'#8bb6cb',fillOpacity:.36}).addTo(map);
    campus.on('click',event=>{L.DomEvent.stopPropagation(event);handlers.current.onChoose(campusPlace);});
    const routePane=map.createPane('routeLayer');
    routePane.style.zIndex=430;
    routePane.style.pointerEvents='none';
    const routeHitRenderer=L.svg({pane:'routeLayer',padding:.2});
    const overlays=L.layerGroup().addTo(map);
    const markers=L.layerGroup().addTo(map);
    const poiLabels=L.layerGroup().addTo(map);
    const parkMarkers=new Map();
    const riverPaths=new Map();
    function label(point,name,detail,style,choose,group=markers,iconKind) {
      const marker=L.marker(point,{icon:L.divIcon({
        className:'atlas-map-icon',html:makeLabel(name,detail,style,iconKind),iconSize:[0,0],iconAnchor:[0,0],
      }),title:name,keyboard:true,alt:name});
      marker.on('click',event=>{L.DomEvent.stopPropagation(event);choose();});
      marker.addTo(group);
      return marker;
    }
    label(campusPlace.at,campusPlace.name,'캠퍼스','campus-marker',()=>handlers.current.onChoose(campusPlace));
    for(const park of geography.parks){
      const rating=parks.find(item=>item.id===park.id);
      L.polygon(park.shape,{color:rating.shade,weight:1.5,fillColor:'#a7c68c',fillOpacity:.72})
        .on('click',event=>{L.DomEvent.stopPropagation(event);handlers.current.onChoose(park);}).addTo(map);
      parkMarkers.set(park.id,label(park.at,park.name,rating.rating,'park-marker',()=>handlers.current.onChoose(park),markers,'park'));
    }
    for(const line of railLines.values()){
      L.polyline(line.paths,{color:'#82708e',weight:3,dashArray:'7 4',opacity:.88,interactive:false}).addTo(map);
      L.polyline(line.paths,{weight:13,opacity:0.01,bubblingMouseEvents:false})
        .on('click',event=>handlers.current.onChoose({...line,at:event.latlng})).addTo(map);
    }
    for(const station of window.railMap.stations){
      label(station.at,station.name,'','rail-marker',()=>handlers.current.onChoose(station),markers,'rail');
    }
    if(window.streetMap.confluence){
      L.circleMarker(window.streetMap.confluence,{radius:4,color:'#77939a',fillColor:'#e8f0ef',
        fillOpacity:1,weight:2,interactive:false}).addTo(map)
        .bindTooltip('안산천·화정천 합류점',{permanent:true,direction:'bottom',offset:[0,5],className:'water-label'});
    }
    const banwol=window.streetMap.rivers.find(river=>river.name==='반월천');
    if(banwol){
      L.tooltip({permanent:true,direction:'center',className:'water-label'})
        .setLatLng(banwol.path[Math.floor(banwol.path.length/2)]).setContent(banwol.name).addTo(map);
    }
    for(const walk of window.riverWalks){
      const choose=()=>handlers.current.onChoose(walk);
      const hit=L.polyline(walk.path,{weight:18,opacity:0.01,bubblingMouseEvents:false}).addTo(map);
      const line=L.polyline(walk.path,{color:'#617779',weight:2,dashArray:'4 5',opacity:.6,interactive:false}).addTo(map);
      hit.on('click',choose);
      riverPaths.set(walk.id,line);
      label(walk.at,walk.name,'산책로','river-marker',choose);
    }
    function refresh() {
      const zoom=map.getZoom();
      const scale=zoom>=17?1.65:zoom>=16?1.2:1;
      [[localEdge,3.4],[localFill,2.6],[mainEdge,6],[mainFill,4.5],[footLine,1.2]]
        .forEach(([layer,weight])=>layer.setStyle({weight:weight*scale}));
      const area=map.getBounds();
      const occupied=new Set();
      poiLabels.clearLayers();
      for(const item of geography.poi){
        if(zoom<15 || !area.contains(item.at) || !(commercialKinds.has(item.kind)||['school','university','library','post_office','museum','hospital','clinic','park'].includes(item.kind)))continue;
        const pixel=map.latLngToContainerPoint(item.at);
        const key=Math.round(pixel.x/(zoom>=17?92:155))+':'+Math.round(pixel.y/(zoom>=17?46:80));
        if(occupied.has(key))continue;
        occupied.add(key);
        label(item.at,item.name,'','poi-marker',()=>handlers.current.onChoose(item),poiLabels,placeIcon(item));
      }
    }
    map.on('moveend',refresh);
    map.on('click',()=>handlers.current.onClose());
    const heading=frame.current.closest('.geographic-layout').querySelector('.atlas-heading');
    function mapPadding(includeDetails=false){
      const details=includeDetails&&frame.current.closest('.geographic-layout').querySelector('.details');
      const narrow=matchMedia('(max-width: 760px)').matches;
      const directory=frame.current.closest('.geographic-layout').querySelector('.place-directory');
      const expanded=directory?.querySelector('[aria-expanded=true]');
      return {
        paddingTopLeft:[!narrow&&expanded?directory.offsetWidth+32:22,heading.offsetHeight+30],
        paddingBottomRight:[details&&!narrow?details.offsetWidth+30:22,details&&narrow?details.offsetHeight+20:26],
      };
    }
    map.fitBounds(overview,mapPadding());
    const observer=new ResizeObserver(()=>map.invalidateSize({pan:false}));
    observer.observe(frame.current);
    instance.current={map,overlays,label,parkMarkers,riverPaths,routeHitRenderer,mapPadding};
    return ()=>{observer.disconnect();map.remove();instance.current=null;};
  },[]);

  React.useEffect(()=>{
    if(!instance.current)return;
    const {map,overlays,label,parkMarkers,riverPaths,routeHitRenderer,mapPadding}=instance.current;
    for(const [id,line] of riverPaths)line.setStyle({opacity:id===place?.id?0:.6});
    for(const marker of parkMarkers.values())marker.unbindTooltip();
    overlays.clearLayers();
    if(!place)return;
    map.invalidateSize({pan:false});
    function activeRouteHit(paths,handler){
      return L.polyline(paths,{renderer:routeHitRenderer,weight:18,opacity:0,
        className:'active-route-hit',bubblingMouseEvents:false})
        .on('click',handler).addTo(overlays);
    }
    const closeSelectedRoute=()=>handlers.current.onClose();
    const park=geoParks.get(place.id);
    if(park){
      const rating=parks.find(item=>item.id===park.id);
      const color=rating.color;
      L.polygon(park.shape,{color:'#487456',weight:2.5,dashArray:'6 4',fillColor:'#94bb76',fillOpacity:.22,interactive:false}).addTo(overlays);
      if(park.route){
        const path=park.route.path;
        L.polyline(path,{pane:'routeLayer',color:'#fffdf4',weight:8,interactive:false}).addTo(overlays);
        L.polyline(path,{pane:'routeLayer',color,weight:5,interactive:false}).addTo(overlays);
        let walkCard=null;
        activeRouteHit(path,event=>{
            if(walkCard&&map.hasLayer(walkCard)){
              overlays.removeLayer(walkCard);
              walkCard=null;
              return;
            }
            if(walkCard)overlays.removeLayer(walkCard);
            const card=document.createElement('div');
            card.className='park-walk-info';
            const title=document.createElement('strong');
            title.textContent=park.name+' 도보 경로';
            const distance=document.createElement('p');
            distance.textContent='ERICA 캠퍼스 입구에서 '+(park.route.meters/1000).toFixed(2)+' km';
            card.append(title,distance);
            walkCard=L.popup({offset:[0,-10],autoPan:false,closeOnClick:false,maxWidth:220,className:'park-walk-popup'})
              .setLatLng(event.latlng).setContent(card).addTo(overlays);
          });
        L.circleMarker(path[0],{pane:'routeLayer',radius:5,color,fillColor:'#fff',fillOpacity:1,interactive:false}).addTo(overlays);
        L.circleMarker(path.at(-1),{pane:'routeLayer',radius:5,color,fillColor:'#fff',fillOpacity:1,interactive:false}).addTo(overlays);
        map.fitBounds(L.latLngBounds([...path,park.at]),{...mapPadding(true),maxZoom:17});
      } else map.setView(park.at,17);
      const marker=parkMarkers.get(park.id);
      const summary=document.createElement('div');
      const title=document.createElement('strong');
      title.textContent='평점 '+rating.rating;
      const feature=document.createElement('div');
      feature.textContent=rating.feature.join(' ')+' · 조명 '+rating.lighting;
      summary.append(title,feature);
      const x=map.latLngToContainerPoint(park.at).x;
      const right=x<map.getSize().x/2;
      const halfLabel=marker.getElement().firstElementChild.getBoundingClientRect().width/2;
      marker.bindTooltip(summary,{permanent:true,direction:right?'right':'left',
        offset:[(right?1:-1)*(halfLabel+5),-13],className:'park-quick-info'}).openTooltip();
    } else if(place.kind==='river'){
      const bounds=L.latLngBounds(place.path);
      L.polyline(place.path,{pane:'routeLayer',color:'#fffdf4',weight:9,interactive:false}).addTo(overlays);
      L.polyline(place.path,{pane:'routeLayer',color:'#176cc2',weight:5,interactive:false}).addTo(overlays);
      activeRouteHit(place.path,closeSelectedRoute);
      map.fitBounds(bounds,{...mapPadding(),maxZoom:17,animate:false});
      const card=document.createElement('div');
      card.className='river-info';
      const title=document.createElement('strong');
      title.textContent=place.name+' 산책로';
      const profile=window.riverProfiles[place.name];
      const details=document.createElement('dl');
      const unknown='자료 확인 필요';
      const rows=[
        ['구간',place.section],
        ['하천 연장',profile.length+' · 지방하천 지정 구간'],
        ['하천 폭','구간별 폭 자료 미확인'],
        ['물길',place.name==='화정천'?'안산천 합류':'화정천 합류 후 시화호 방향'],
        ['산책로 길이',(place.meters/1000).toFixed(2)+' km · 지도 표시 구간'],
        ['산책로 폭',unknown],
        ['노면',window.riverSurfaces[place.id]||unknown],
        ['조명',profile.lighting],
      ];
      for(const [label,value] of rows){
        const term=document.createElement('dt');
        const text=document.createElement('dd');
        term.textContent=label;
        text.textContent=value;
        details.append(term,text);
      }
      const sources=document.createElement('div');
      sources.className='river-sources';
      for(const [label,url] of [
        ['하천 연장·합류 자료',window.riverLengthSource],
        ['OpenStreetMap', 'https://www.openstreetmap.org/way/'+place.ways[0]],
        ...(profile.lightingSource?[['조명 자료',profile.lightingSource]]:[]),
      ]){
        const link=document.createElement('a');
        link.href=url;
        link.target='_blank';
        link.rel='noopener noreferrer';
        link.textContent=label;
        sources.append(link);
      }
      const close=document.createElement('button');
      close.type='button';
      close.className='river-close';
      close.setAttribute('aria-label','하천 정보 닫기');
      close.textContent='×';
      close.addEventListener('click',()=>handlers.current.onClose());
      card.append(title,details,sources,close);
      L.popup({closeButton:false,closeOnClick:false,autoPan:true,autoPanPadding:[12,12],maxWidth:250,offset:[0,-20],className:'river-popup'})
        .setLatLng(place.at).setContent(card).addTo(overlays);
    } else if(place.kind==='rail'){
      const line=place.line?railLines.get(place.line):place;
      if(place.line)map.fitBounds(L.latLngBounds([place.at,place.at]),{...mapPadding(),maxZoom:17});
      else if(!map.getBounds().contains(place.at))map.panTo(place.at,{animate:false});
      L.polyline(line.paths,{pane:'routeLayer',color:'#fff9ff',weight:8,interactive:false}).addTo(overlays);
      L.polyline(line.paths,{pane:'routeLayer',color:'#853bbc',weight:5,interactive:false}).addTo(overlays);
      activeRouteHit(line.paths,closeSelectedRoute);
      const card=document.createElement('div');
      card.className='river-info rail-info';
      const title=document.createElement('strong');
      title.textContent=place.name;
      const details=document.createElement('dl');
      const rows=[
        ['운행 노선',line.name],
        ['지도 내 구간',line.section],
        ['이용객',window.railRidership?.[place.name]||'이 구간의 최신 승하차 수치 미확인'],
      ];
      for(const [label,value] of rows){
        const term=document.createElement('dt'),text=document.createElement('dd');
        term.textContent=label;
        text.textContent=value;
        details.append(term,text);
      }
      const links=document.createElement('div');
      links.className='river-sources';
      for(const [label,url] of [
        ...(window.railRidership[place.name]?[['2016년 역별 통계',window.railRidershipSource]]:[]),
        ['코레일 승하차 자료','https://www.data.go.kr/data/3037646/fileData.do'],
        ['수인분당선 역간거리','https://www.data.go.kr/data/15041284/fileData.do'],
      ]){
        const link=document.createElement('a');
        link.href=url;
        link.target='_blank';
        link.rel='noopener noreferrer';
        link.textContent=label;
        links.append(link);
      }
      const close=document.createElement('button');
      close.type='button';
      close.className='river-close rail-close';
      close.setAttribute('aria-label','전철 정보 닫기');
      close.textContent='×';
      close.addEventListener('click',()=>handlers.current.onClose());
      card.append(title,details,links,close);
      L.popup({closeButton:false,closeOnClick:false,autoPan:true,maxWidth:245,offset:[0,-23],className:'rail-popup'})
        .setLatLng(place.at).setContent(card).addTo(overlays);
    } else if(place.kind==='road'){
      L.polyline(place.paths,{pane:'routeLayer',color:'#8d620f',weight:9,interactive:false}).addTo(overlays);
      L.polyline(place.paths,{pane:'routeLayer',color:'#ffcf42',weight:6,interactive:false}).addTo(overlays);
      activeRouteHit(place.paths,closeSelectedRoute);
      for(const end of place.ends){
        L.circleMarker(end,{pane:'routeLayer',radius:4,color:'#8d620f',fillColor:'#ffdc73',
          fillOpacity:1,interactive:false}).addTo(overlays);
      }
      const card=document.createElement('div');
      card.className='river-info road-info';
      const title=document.createElement('strong');
      title.textContent=place.name;
      const details=document.createElement('dl');
      for(const [label,value] of [
        ['도로 유형',roadGrades[place.grade]||'주요 도로'],
        ['구간 시작',place.labels[0]],
        ['구간 끝',place.labels[1]],
        ['교통량','이 구간과 일치하는 관측값 미확인'],
      ]){
        const term=document.createElement('dt');
        const text=document.createElement('dd');
        term.textContent=label;
        text.textContent=value;
        details.append(term,text);
      }
      const link=document.createElement('a');
      link.href='https://its.ansan.go.kr/openLinkDay.do';
      link.target='_blank';
      link.rel='noopener noreferrer';
      link.textContent='안산시 구간별 교통 통계';
      const close=document.createElement('button');
      close.type='button';
      close.className='road-close river-close';
      close.setAttribute('aria-label','도로 정보 닫기');
      close.textContent='×';
      close.addEventListener('click',()=>handlers.current.onClose());
      card.append(title,details,link,close);
      L.popup({closeButton:false,closeOnClick:false,autoPan:true,maxWidth:245,offset:[0,-12],className:'road-popup'})
        .setLatLng(place.at).setContent(card).addTo(overlays);
    } else if(place.id==='campus'){
      map.fitBounds(geography.campus,{...mapPadding(true),maxZoom:17});
    } else {
      label(place.at,place.name,'','selected-marker',()=>handlers.current.onChoose(place),overlays,placeIcon(place));
      L.circleMarker(place.at,{radius:12,color:'#b27833',weight:3,fillOpacity:.3,interactive:false}).addTo(overlays);
      map.fitBounds(L.latLngBounds([place.at,place.at]),{...mapPadding(true),maxZoom:18});
    }
  },[place]);
  return h('div',{className:'geo-map',ref:frame,role:'region','aria-label':'ERICA 실제 위치 지도'});
}





