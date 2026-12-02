import api from './api';

export const publicApi = {
  getPosts: (params = {}) => api.get('/posts', { params }).then((r) => r.data),
  getTrending: (limit = 5) => api.get('/posts/trending', { params: { limit } }).then((r) => r.data),
  getPostBySlug: (slug) => api.get(`/posts/${slug}`).then((r) => r.data),
  getCategories: () => api.get('/categories').then((r) => r.data),
  getTags: () => api.get('/tags').then((r) => r.data),
  getAuthorBySlug: (slug) => api.get(`/authors/${slug}`).then((r) => r.data)
};

export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials).then((r) => r.data),
  refresh: () => api.post('/auth/refresh').then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data)
};

export const adminApi = {
  getStats: () => api.get('/admin/stats').then((r) => r.data),
  listPosts: (params = {}) => api.get('/admin/posts', { params }).then((r) => r.data),
  getPost: (id) => api.get(`/admin/posts/${id}`).then((r) => r.data),
  createPost: (payload) => api.post('/admin/posts', payload).then((r) => r.data),
  updatePost: (id, payload) => api.put(`/admin/posts/${id}`, payload).then((r) => r.data),
  updatePostStatus: (id, payload) => api.patch(`/admin/posts/${id}/status`, payload).then((r) => r.data),
  toggleFeatured: (id, payload) => api.patch(`/admin/posts/${id}/featured`, payload).then((r) => r.data),
  deletePost: (id) => api.delete(`/admin/posts/${id}`).then((r) => r.data),

  listCategories: () => api.get('/admin/categories').then((r) => r.data),
  createCategory: (payload) => api.post('/admin/categories', payload).then((r) => r.data),
  updateCategory: (id, payload) => api.put(`/admin/categories/${id}`, payload).then((r) => r.data),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`).then((r) => r.data),

  listTags: () => api.get('/admin/tags').then((r) => r.data),
  createTag: (payload) => api.post('/admin/tags', payload).then((r) => r.data),
  deleteTag: (id) => api.delete(`/admin/tags/${id}`).then((r) => r.data),

  listAuthors: () => api.get('/admin/authors').then((r) => r.data),
  createAuthor: (payload) => api.post('/admin/authors', payload).then((r) => r.data),
  updateAuthor: (id, payload) => api.put(`/admin/authors/${id}`, payload).then((r) => r.data),
  deleteAuthor: (id) => api.delete(`/admin/authors/${id}`).then((r) => r.data),

  listMedia: () => api.get('/admin/media').then((r) => r.data),
  uploadMedia: (file, altText = '') => {
    const formData = new FormData();
    formData.append('image', file);
    if (altText) formData.append('altText', altText);
    return api
      .post('/admin/media/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      .then((r) => r.data);
  },
  deleteMedia: (id) => api.delete(`/admin/media/${id}`).then((r) => r.data)
};
