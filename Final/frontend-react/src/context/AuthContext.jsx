import {createContext,useContext,useEffect,useState} from 'react';
import {api} from '../lib/api';
const AuthContext=createContext(null);
export function AuthProvider({children}){
 const [user,setUser]=useState(()=>{try{return JSON.parse(sessionStorage.getItem('currentUser')||'null')}catch{return null}});
 const [ready,setReady]=useState(false);
 useEffect(()=>{(async()=>{if(sessionStorage.getItem('token')){try{const r=await api.me();setUser(r.user);sessionStorage.setItem('currentUser',JSON.stringify(r.user))}catch{sessionStorage.removeItem('token');sessionStorage.removeItem('currentUser');setUser(null)}}setReady(true)})()},[]);
 const signIn=(payload)=>{sessionStorage.setItem('token',payload.token);sessionStorage.setItem('currentUser',JSON.stringify(payload.user));setUser(payload.user)};
 const signOut=()=>{sessionStorage.removeItem('token');sessionStorage.removeItem('currentUser');setUser(null)};
 return <AuthContext.Provider value={{user,ready,signIn,signOut}}>{children}</AuthContext.Provider>
}
export const useAuth=()=>useContext(AuthContext);
