// Global variables
let allProducts = [];
let filteredProducts = [];
let currentPage = 1;
let pageSize = 10;
let currentSort = { field: null, order: null };

// API URL
const API_URL = 'https://api.escuelajs.co/api/v1/products';

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    getAllProducts();
});

// Fetch all products from API
async function getAllProducts() {
    const loading = document.getElementById('loading');
    const tableBody = document.getElementById('productTableBody');
    
    try {
        loading.classList.remove('hidden');
        tableBody.innerHTML = '';
        
        const response = await fetch(API_URL);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        allProducts = await response.json();
        filteredProducts = [...allProducts];
        
        loading.classList.add('hidden');
        renderTable();
        renderPagination();
        updateInfo();
        
        console.log(`Đã tải ${allProducts.length} sản phẩm từ API`);
        
    } catch (error) {
        loading.classList.add('hidden');
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="no-data">
                    Lỗi khi tải dữ liệu: ${error.message}<br>
                    <button onclick="getAllProducts()" style="margin-top: 10px; padding: 10px 20px; cursor: pointer;">
                        Thử lại
                    </button>
                </td>
            </tr>
        `;
        console.error('Error fetching products:', error);
    }
}

// Render table with current page data
function renderTable() {
    const tableBody = document.getElementById('productTableBody');
    
    // Calculate pagination
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const pageData = filteredProducts.slice(startIndex, endIndex);
    
    if (pageData.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="no-data">Không tìm thấy sản phẩm nào</td>
            </tr>
        `;
        return;
    }
    
    let html = '';
    
    pageData.forEach(product => {
        // Get all images and try to find a working one
        let imageHtml = '';
        
        if (product.images && product.images.length > 0) {
            // Clean all image URLs
            const images = product.images
                .map(img => img.replace(/[\[\]"]/g, '').trim())
                .filter(img => img.startsWith('http'));
            
            if (images.length > 0) {
                // Try first image, if fails will show placeholder
                imageHtml = `<img src="${images[0]}" alt="${product.title}" loading="lazy" onerror="handleImageError(this)">`;
            } else {
                imageHtml = '<div class="no-image-placeholder">No Image</div>';
            }
        } else {
            imageHtml = '<div class="no-image-placeholder">No Image</div>';
        }
        
        html += `
            <tr>
                <td>${product.id}</td>
                <td class="image-cell">${imageHtml}</td>
                <td>${product.title}</td>
                <td>$${product.price}</td>
                <td>${product.category?.name || 'N/A'}</td>
                <td class="description-cell">
                    <div class="description-content">${product.description || 'Không có mô tả'}</div>
                </td>
            </tr>
        `;
    });
    
    tableBody.innerHTML = html;
}

// Clean image URL (remove extra quotes if any)
function cleanImageUrl(url) {
    if (!url) return null;
    // Remove extra quotes that sometimes appear in the API data
    let cleanUrl = url.replace(/[\[\]"']/g, '').trim();
    // Check if URL is valid
    if (!cleanUrl.startsWith('http')) {
        return null;
    }
    return cleanUrl;
}

// Handle image error - improved version
function handleImageError(img) {
    // Prevent infinite loop
    if (img.getAttribute('data-error-handled')) {
        return;
    }
    img.setAttribute('data-error-handled', 'true');
    
    img.style.display = 'none';
    const placeholder = document.createElement('div');
    placeholder.className = 'no-image-placeholder';
    placeholder.textContent = '🖼️ No Image';
    img.parentNode.appendChild(placeholder);
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Render pagination buttons
function renderPagination() {
    const pagination = document.getElementById('pagination');
    const totalPages = Math.ceil(filteredProducts.length / pageSize);
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let html = '';
    
    // Previous button
    html += `<button onclick="goToPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>« Trước</button>`;
    
    // Page numbers
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    if (startPage > 1) {
        html += `<button onclick="goToPage(1)">1</button>`;
        if (startPage > 2) {
            html += `<button disabled>...</button>`;
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        html += `<button onclick="goToPage(${i})" class="${i === currentPage ? 'active' : ''}">${i}</button>`;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            html += `<button disabled>...</button>`;
        }
        html += `<button onclick="goToPage(${totalPages})">${totalPages}</button>`;
    }
    
    // Next button
    html += `<button onclick="goToPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>Sau »</button>`;
    
    pagination.innerHTML = html;
}

// Go to specific page
function goToPage(page) {
    const totalPages = Math.ceil(filteredProducts.length / pageSize);
    
    if (page < 1 || page > totalPages) return;
    
    currentPage = page;
    renderTable();
    renderPagination();
    updateInfo();
    
    // Scroll to top of table
    document.getElementById('productTable').scrollIntoView({ behavior: 'smooth' });
}

// Handle search input
function handleSearch() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    
    if (searchTerm === '') {
        filteredProducts = [...allProducts];
    } else {
        filteredProducts = allProducts.filter(product => 
            product.title.toLowerCase().includes(searchTerm)
        );
    }
    
    // Apply current sort if any
    if (currentSort.field && currentSort.order) {
        applySort();
    }
    
    currentPage = 1;
    renderTable();
    renderPagination();
    updateInfo();
}

// Handle page size change
function handlePageSizeChange() {
    pageSize = parseInt(document.getElementById('pageSize').value);
    currentPage = 1;
    renderTable();
    renderPagination();
    updateInfo();
}

// Sort by name
function sortByName(order) {
    currentSort = { field: 'name', order: order };
    applySort();
    renderTable();
    renderPagination();
}

// Sort by price
function sortByPrice(order) {
    currentSort = { field: 'price', order: order };
    applySort();
    renderTable();
    renderPagination();
}

// Apply current sort
function applySort() {
    if (currentSort.field === 'name') {
        filteredProducts.sort((a, b) => {
            const nameA = a.title.toLowerCase();
            const nameB = b.title.toLowerCase();
            if (currentSort.order === 'asc') {
                return nameA.localeCompare(nameB);
            } else {
                return nameB.localeCompare(nameA);
            }
        });
    } else if (currentSort.field === 'price') {
        filteredProducts.sort((a, b) => {
            if (currentSort.order === 'asc') {
                return a.price - b.price;
            } else {
                return b.price - a.price;
            }
        });
    }
}

// Reset sort
function resetSort() {
    currentSort = { field: null, order: null };
    
    // Reapply search filter
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    if (searchTerm === '') {
        filteredProducts = [...allProducts];
    } else {
        filteredProducts = allProducts.filter(product => 
            product.title.toLowerCase().includes(searchTerm)
        );
    }
    
    currentPage = 1;
    renderTable();
    renderPagination();
    updateInfo();
}

// Update info text
function updateInfo() {
    const info = document.getElementById('info');
    const totalPages = Math.ceil(filteredProducts.length / pageSize);
    const startIndex = (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, filteredProducts.length);
    
    if (filteredProducts.length === 0) {
        info.innerHTML = 'Không có sản phẩm nào';
    } else {
        info.innerHTML = `
            Hiển thị ${startIndex} - ${endIndex} trong tổng số ${filteredProducts.length} sản phẩm 
            | Trang ${currentPage} / ${totalPages}
            ${allProducts.length !== filteredProducts.length ? ` | (Đã lọc từ ${allProducts.length} sản phẩm)` : ''}
        `;
    }
}

// Hàm xử lý lỗi hình ảnh
function handleImageError(img) {
    // Prevent infinite loop
    if (img.getAttribute('data-error-handled')) {
        return;
    }
    img.setAttribute('data-error-handled', 'true');
    
    img.style.display = 'none';
    const placeholder = document.createElement('div');
    placeholder.className = 'no-image-placeholder';
    placeholder.textContent = '🖼️ No Image';
    img.parentNode.appendChild(placeholder);
}
