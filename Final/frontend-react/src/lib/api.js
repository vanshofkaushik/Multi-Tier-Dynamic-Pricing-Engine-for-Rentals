const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const token = () => sessionStorage.getItem('token');
async function request(path, options = {}) {
  const headers = { Accept: 'application/json', ...(options.body ? {'Content-Type':'application/json'} : {}), ...(token() ? {Authorization:`Bearer ${token()}`} : {}), ...options.headers };
  let response;
  try { response = await fetch(`${API_URL}${path}`, {...options, headers, cache:'no-store'}); }
  catch { throw new Error('Cannot reach the DynamicRent server. Start the backend on port 5000 and try again.'); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.error || `Request failed (${response.status})`);
  return data;
}
const normalizeProperty = p => p ? {...p, id:String(p._id || p.id), title:p.title || p.name, currentPrice:p.currentPrice ?? p.pricePerNight, basePrice:p.basePrice ?? p.pricePerNight} : p;
const normalizeBooking = b => b ? {...b, id:String(b._id || b.id), property:typeof b.propertyId === 'object' ? normalizeProperty(b.propertyId) : null} : b;
export const api = {
  health:()=>request('/health'),
  login: data=>request('/auth/login',{method:'POST',body:JSON.stringify(data)}),
  register: data=>request('/auth/register',{method:'POST',body:JSON.stringify(data)}),
  me:()=>request('/auth/me'),
  properties: async(filters={})=>{const q=new URLSearchParams(Object.entries(filters).filter(([,v])=>v!==''&&v!=null));const r=await request(`/properties${q.size?'?'+q:''}`);return (r.data||[]).map(normalizeProperty)},
  property:async id=>normalizeProperty((await request(`/properties/${id}`)).data),
  createProperty:async data=>normalizeProperty((await request('/properties',{method:'POST',body:JSON.stringify(data)})).data),
  updateProperty:async(id,data)=>normalizeProperty((await request(`/properties/${id}`,{method:'PUT',body:JSON.stringify(data)})).data),
  deleteProperty:id=>request(`/properties/${id}`,{method:'DELETE'}),
  bookings:async(filters={})=>{const q=new URLSearchParams(Object.entries(filters).filter(([,v])=>v));const r=await request(`/bookings${q.size?'?'+q:''}`);return (r.data||[]).map(normalizeBooking)},
  createBooking:async data=>normalizeBooking((await request('/bookings',{method:'POST',body:JSON.stringify(data)})).data),
  updateBooking:(id,status)=>request(`/bookings/${id}/status`,{method:'PATCH',body:JSON.stringify({status})}),
  quote:async(id,checkIn,checkOut)=> (await request(`/pricing/${id}?${new URLSearchParams({checkIn,checkOut})}`)).data,
  approvePrice:(id,approvedPrice,quoteId)=>request(`/pricing/${id}/approve`,{method:'POST',body:JSON.stringify({approvedPrice,quoteId})}),
  pricingHistory:async id=>(await request(`/pricing/${id}/history`)).data||[]
};
export const money = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(n)||0);
export const date = d => d ? new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : '—';
