// src/utils/api.js
import axios from 'axios';

const BASE = '/api';

export const fetchOverview   = (hours = 24) => axios.get(`${BASE}/network/overview?hours=${hours}`);
export const fetchLive       = ()            => axios.get(`${BASE}/network/live`);
export const fetchCells      = ()            => axios.get(`${BASE}/cells`);
export const fetchCell       = (id, hours=24)=> axios.get(`${BASE}/cell/${id}?hours=${hours}`);
export const fetchRecs       = ()            => axios.get(`${BASE}/network/recommendations`);
export const fetchAnomalies  = (hours = 24) => axios.get(`${BASE}/network/anomalies?hours=${hours}`);
