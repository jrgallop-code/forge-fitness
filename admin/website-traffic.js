export function renderWebsiteTraffic(root, api) {
  root.innerHTML = `<section class="website-analytics"><div class="wa-header"><div><h1>Website Analytics</h1><p>leveluphypertrophy.com · first-party traffic</p></div><div class="wa-controls"><label>Period <select data-period><option value="24h">Last 24 hours</option><option value="7d" selected>Last 7 days</option><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option></select></label><button type="button" class="owner-primary" data-refresh>Refresh</button></div></div><p class="wa-note">Visits are estimated browser-tab sessions, not unique people. App Store clicks are outbound clicks, not confirmed downloads. Visitors who block tracking may not be counted.</p><div data-data role="status" aria-live="polite"></div><div class="wa-external"><a href="https://analytics.google.com/" target="_blank" rel="noopener">Google Analytics (unique users &amp; devices)</a><a href="https://search.google.com/search-console" target="_blank" rel="noopener">Google Search Console (impressions &amp; clicks)</a><a href="https://appstoreconnect.apple.com/analytics" target="_blank" rel="noopener">App Store Connect (downloads &amp; sales)</a></div></section>`;
  const data = root.querySelector("[data-data]"), period = root.querySelector("[data-period]"), refresh = root.querySelector("[data-refresh]");
  const cache = new Map(); let seq = 0;
  const n = v => Number.isFinite(Number(v)) ? Math.max(0,Number(v)) : 0;
  const num = v => n(v).toLocaleString();
  const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const pct = (a,b) => n(b) ? (100*n(a)/n(b)).toFixed(1)+"%" : "—";
  const date = s => new Date(s).toLocaleString();
  const label = {direct:"Direct",google:"Google",bing:"Bing",reddit:"Reddit",social:"Social",other:"Other"};
  const table = (rows,key) => rows.length ? '<div class="wa-table"><table><thead><tr><th>'+ (key==="path"?"Page":"Source") +'</th><th>Views</th><th>'+ (key==="path"?"Store clicks":"Visits") +'</th></tr></thead><tbody>'+rows.map(x=>'<tr><th scope="row">'+esc(key==="source"?label[x[key]]||x[key]:x[key])+'</th><td>'+num(x.views)+'</td><td>'+num(key==="path"?x.clicks:x.visits)+'</td></tr>').join("")+'</tbody></table></div>' : '<p class="wa-note">No recorded traffic in this period.</p>';
  function paint(r, fetchedAt) {
    const totals=r.totals||{}, series=Array.isArray(r.series)?r.series:[], pages=Array.isArray(r.pages)?r.pages:[], sources=Array.isArray(r.sources)?r.sources:[];
    const max=Math.max(1,...series.map(x=>n(x.views)),...series.map(x=>n(x.visits)));
    const chart=series.map(x=>'<div class="wa-bar-group" title="'+esc(date(x.at)+": "+num(x.views)+" views, "+num(x.visits)+" visits")+'"><div class="wa-bar visits" style="height:'+n(x.visits)/max*100+'%"></div><div class="wa-bar views" style="height:'+n(x.views)/max*100+'%"></div></div>').join("");
    const search=sources.filter(x=>["google","bing"].includes(x.source)).reduce((s,x)=>s+n(x.visits),0);
    const cards=[["Estimated visits",num(totals.visits)],["Page views",num(totals.views)],["App Store clicks",num(totals.clicks)],["Store clicks / 100 visits",n(totals.visits)?(100*n(totals.clicks)/n(totals.visits)).toFixed(1):"—"],["Search visits",num(search)],["Search share",pct(search,totals.visits)]];
    data.innerHTML='<div class="wa-kpis">'+cards.map(([k,v])=>'<div class="wa-kpi"><span>'+k+'</span><strong>'+v+'</strong></div>').join("")+'</div>'+(!n(totals.views)?'<p class="wa-note">No page views have been recorded in this period. This can mean no traffic, tracking was blocked, or the tracking deployment is not collecting yet. Check Google Analytics realtime to verify collection.</p>':'')+'<div class="wa-panel"><h2>Traffic over time</h2><div class="wa-legend"><span>● Visits</span><span>● Page views</span></div><div class="wa-chart" aria-label="Hourly or daily traffic bars showing visits and page views">'+chart+'</div><div class="wa-dates"><span>'+esc(date(r.start))+'</span><span>Last fetched '+esc(date(fetchedAt))+'</span></div></div><div class="wa-split"><div class="wa-panel"><h2>Most visited pages</h2>'+table(pages,"path")+'</div><div class="wa-panel"><h2>Traffic sources</h2>'+table(sources,"source")+'</div></div>';
  }
  async function load(force=false) {
    const token=++seq,key=period.value; const hit=cache.get(key);
    if(!force&&hit&&Date.now()-hit.at<300000){paint(hit.data,hit.at);refresh.disabled=false;return;}
    refresh.disabled=true;data.textContent="Loading website traffic…";
    try {
      const r=await api("/v1/admin/website-traffic?period="+encodeURIComponent(key));
      if(token!==seq)return;
      if(!r||!r.totals||!Array.isArray(r.series))throw new Error("Traffic data is unavailable.");
      const at=Date.now();cache.set(key,{data:r,at});paint(r,at);
    } catch(e){if(token===seq)data.textContent=e.message||"Unable to load website traffic.";}
    finally{if(token===seq)refresh.disabled=false;}
  }
  period.onchange=()=>load();refresh.onclick=()=>load(true);load();
}
