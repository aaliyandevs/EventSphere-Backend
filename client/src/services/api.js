import axios from 'axios'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
});


api.interceptors.request.use(
    function (config) {
        // Do something before the request is sent
        console.log('Request sent:', config.method);
        return config;
    },
    function (error) {
        // Do something with the request error
        return Promise.reject(error);
    }
);

// Add a response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API request failed", {
      url: error.config ? api.getUri(error.config) : undefined,
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
    });

    return Promise.reject(error);
  }
);

export default api;