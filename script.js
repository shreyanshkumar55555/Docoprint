// Global variables
let uploadedFiles = [];
let selectedPickup = null;
let currentQuantity = 1;
let savedOrders = JSON.parse(localStorage.getItem('savedOrders')) || [];

// Pricing configuration
const pricing = {
    basePrice: 0.10,
    paperSize: {
        'A4': 0.00,
        'A3': 0.50,
        'A2': 1.00,
        'A1': 2.00,
        'A0': 3.00
    },
    printType: {
        'bw': 0.00,
        'color': 0.25
    },
    duplex: {
        'single': 0.00,
        'double': 0.10
    },
    binding: {
        'none': 0.00,
        'stapled': 0.50,
        'spiral': 2.00
    },
    additional: {
        'stickFiles': 1.00,
        'laminating': 0.50
    }
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    updatePrice();
});

// Initialize all event listeners
function initializeEventListeners() {
    // File upload
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    
    uploadArea.addEventListener('click', () => fileInput.click());
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    fileInput.addEventListener('change', handleFileSelect);
    
    // Print customization options
    const customizationInputs = document.querySelectorAll('input[name="paperSize"], input[name="printType"], input[name="duplex"], input[name="binding"], input[type="checkbox"]');
    customizationInputs.forEach(input => {
        input.addEventListener('change', updatePrice);
    });
    
    // Smooth scrolling for navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            if (targetSection) {
                targetSection.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
}

// File upload handlers
function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
}

function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    processFiles(files);
}

function processFiles(files) {
    files.forEach(file => {
        if (isValidFileType(file)) {
            const fileObj = {
                id: Date.now() + Math.random(),
                name: file.name,
                size: formatFileSize(file.size),
                type: getFileType(file.name),
                file: file
            };
            uploadedFiles.push(fileObj);
            displayUploadedFile(fileObj);
        } else {
            showNotification('Invalid file type. Please upload PDF, DOC, DOCX, PPT, PPTX, JPG, or PNG files.', 'error');
        }
    });
    updatePrice();
}

function isValidFileType(file) {
    const validTypes = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.jpg', '.jpeg', '.png'];
    const fileName = file.name.toLowerCase();
    return validTypes.some(type => fileName.endsWith(type));
}

function getFileType(fileName) {
    const extension = fileName.split('.').pop().toLowerCase();
    const typeMap = {
        'pdf': 'PDF',
        'doc': 'Word',
        'docx': 'Word',
        'ppt': 'PowerPoint',
        'pptx': 'PowerPoint',
        'jpg': 'Image',
        'jpeg': 'Image',
        'png': 'Image'
    };
    return typeMap[extension] || 'Document';
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function displayUploadedFile(fileObj) {
    const uploadedFilesContainer = document.getElementById('uploadedFiles');
    
    const fileItem = document.createElement('div');
    fileItem.className = 'file-item';
    fileItem.innerHTML = `
        <div class="file-info">
            <div class="file-icon">
                <i class="fas fa-file-${getFileIcon(fileObj.type)}"></i>
            </div>
            <div class="file-details">
                <h4>${fileObj.name}</h4>
                <p>${fileObj.type} • ${fileObj.size}</p>
            </div>
        </div>
        <div class="file-actions">
            <button class="file-action" onclick="previewFile('${fileObj.id}')" title="Preview">
                <i class="fas fa-eye"></i>
            </button>
            <button class="file-action" onclick="removeFile('${fileObj.id}')" title="Remove">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    uploadedFilesContainer.appendChild(fileItem);
}

function getFileIcon(type) {
    const iconMap = {
        'PDF': 'pdf',
        'Word': 'word',
        'PowerPoint': 'presentation',
        'Image': 'image'
    };
    return iconMap[type] || 'alt';
}

function removeFile(fileId) {
    uploadedFiles = uploadedFiles.filter(file => file.id !== fileId);
    const fileItem = document.querySelector(`[onclick*="${fileId}"]`).closest('.file-item');
    fileItem.remove();
    updatePrice();
}

function previewFile(fileId) {
    const file = uploadedFiles.find(f => f.id === fileId);
    if (file) {
        showNotification(`Preview for ${file.name} would open here`, 'info');
    }
}

// Price calculation
function updatePrice() {
    const paperSize = document.querySelector('input[name="paperSize"]:checked').value;
    const printType = document.querySelector('input[name="printType"]:checked').value;
    const duplex = document.querySelector('input[name="duplex"]:checked').value;
    const binding = document.querySelector('input[name="binding"]:checked').value;
    
    const additionalOptions = Array.from(document.querySelectorAll('input[type="checkbox"]:checked'))
        .map(checkbox => checkbox.value);
    
    // Calculate prices
    const basePrice = pricing.basePrice;
    const paperSizePrice = pricing.paperSize[paperSize];
    const printTypePrice = pricing.printType[printType];
    const duplexPrice = pricing.duplex[duplex];
    const bindingPrice = pricing.binding[binding];
    
    let additionalPrice = 0;
    additionalOptions.forEach(option => {
        additionalPrice += pricing.additional[option] || 0;
    });
    
    const totalPerPage = basePrice + paperSizePrice + printTypePrice + duplexPrice + bindingPrice + additionalPrice;
    const totalPrice = totalPerPage * currentQuantity * uploadedFiles.length;
    
    // Update UI
    document.getElementById('basePrice').textContent = `$${basePrice.toFixed(2)}`;
    document.getElementById('paperSizePrice').textContent = `+$${paperSizePrice.toFixed(2)}`;
    document.getElementById('printTypePrice').textContent = `+$${printTypePrice.toFixed(2)}`;
    document.getElementById('duplexPrice').textContent = `+$${duplexPrice.toFixed(2)}`;
    document.getElementById('bindingPrice').textContent = `+$${bindingPrice.toFixed(2)}`;
    document.getElementById('additionalPrice').textContent = `+$${additionalPrice.toFixed(2)}`;
    document.getElementById('totalPrice').textContent = `$${totalPrice.toFixed(2)}`;
}

function changeQuantity(delta) {
    currentQuantity = Math.max(1, currentQuantity + delta);
    document.getElementById('quantity').textContent = currentQuantity;
    updatePrice();
}

// Pickup point selection
function selectPickup(pickupId) {
    // Remove previous selection
    document.querySelectorAll('.pickup-card').forEach(card => {
        card.classList.remove('selected');
    });
    
    // Add selection to clicked card
    event.target.closest('.pickup-card').classList.add('selected');
    
    selectedPickup = pickupId;
    
    // Update checkout section
    const pickupNames = {
        'main-library': 'Main Library',
        'engineering': 'Engineering Building',
        'student-center': 'Student Center'
    };
    
    document.getElementById('selectedPickup').innerHTML = `
        <i class="fas fa-map-marker-alt"></i>
        <span>${pickupNames[pickupId]}</span>
    `;
}

// New action button functions
function confirmOrder() {
    if (uploadedFiles.length === 0) {
        showNotification('Please upload at least one file before confirming your order.', 'error');
        return;
    }
    
    if (!selectedPickup) {
        showNotification('Please select a pickup point before confirming your order.', 'error');
        return;
    }
    
    // Populate modal with order details
    populateOrderModal();
    
    // Show modal
    document.getElementById('orderModal').style.display = 'block';
}

function saveForLater() {
    if (uploadedFiles.length === 0) {
        showNotification('Please upload at least one file before saving.', 'error');
        return;
    }
    
    const orderData = {
        id: Date.now(),
        files: uploadedFiles.map(file => ({
            name: file.name,
            size: file.size,
            type: file.type
        })),
        options: {
            paperSize: document.querySelector('input[name="paperSize"]:checked').value,
            printType: document.querySelector('input[name="printType"]:checked').value,
            duplex: document.querySelector('input[name="duplex"]:checked').value,
            binding: document.querySelector('input[name="binding"]:checked').value,
            additional: Array.from(document.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value)
        },
        quantity: currentQuantity,
        pickup: selectedPickup,
        totalPrice: calculateTotalPrice(),
        savedAt: new Date().toISOString()
    };
    
    savedOrders.push(orderData);
    localStorage.setItem('savedOrders', JSON.stringify(savedOrders));
    
    showNotification('Order saved successfully! You can retrieve it later from "My Orders".', 'success');
}

function populateOrderModal() {
    const orderItems = document.getElementById('orderItems');
    const modalTotalPrice = document.getElementById('modalTotalPrice');
    const modalPickupLocation = document.getElementById('modalPickupLocation');
    const modalEstimatedTime = document.getElementById('modalEstimatedTime');
    
    // Clear previous items
    orderItems.innerHTML = '';
    
    // Add file items
    uploadedFiles.forEach(file => {
        const item = document.createElement('div');
        item.className = 'order-item';
        item.innerHTML = `
            <span>${file.name} (${file.type})</span>
            <span>$${(calculateTotalPrice() / uploadedFiles.length).toFixed(2)}</span>
        `;
        orderItems.appendChild(item);
    });
    
    // Add options
    const paperSize = document.querySelector('input[name="paperSize"]:checked').value;
    const printType = document.querySelector('input[name="printType"]:checked').value;
    const duplex = document.querySelector('input[name="duplex"]:checked').value;
    const binding = document.querySelector('input[name="binding"]:checked').value;
    const additional = Array.from(document.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
    
    if (paperSize !== 'A4') {
        addOrderItem('Paper Size', paperSize, pricing.paperSize[paperSize]);
    }
    if (printType === 'color') {
        addOrderItem('Print Type', 'Color', pricing.printType.color);
    }
    if (duplex === 'double') {
        addOrderItem('Duplex', 'Double Sided', pricing.duplex.double);
    }
    if (binding !== 'none') {
        addOrderItem('Binding', binding.charAt(0).toUpperCase() + binding.slice(1), pricing.binding[binding]);
    }
    additional.forEach(option => {
        addOrderItem('Additional', option, pricing.additional[option]);
    });
    
    // Add quantity
    if (currentQuantity > 1) {
        addOrderItem('Quantity', `${currentQuantity} copies`, 0);
    }
    
    // Set total price
    modalTotalPrice.textContent = `$${calculateTotalPrice().toFixed(2)}`;
    
    // Set pickup location
    const pickupNames = {
        'main-library': 'Main Library - Central Campus',
        'engineering': 'Engineering Building - North Campus',
        'student-center': 'Student Center - South Campus'
    };
    modalPickupLocation.innerHTML = `<i class="fas fa-map-marker-alt"></i> ${pickupNames[selectedPickup] || 'No pickup point selected'}`;
    modalEstimatedTime.innerHTML = `<i class="fas fa-clock"></i> Estimated ready time: 2-4 hours`;
}

function addOrderItem(label, value, price) {
    const orderItems = document.getElementById('orderItems');
    const item = document.createElement('div');
    item.className = 'order-item';
    item.innerHTML = `
        <span>${label}: ${value}</span>
        <span>${price > 0 ? '+' : ''}$${price.toFixed(2)}</span>
    `;
    orderItems.appendChild(item);
}

function calculateTotalPrice() {
    const paperSize = document.querySelector('input[name="paperSize"]:checked').value;
    const printType = document.querySelector('input[name="printType"]:checked').value;
    const duplex = document.querySelector('input[name="duplex"]:checked').value;
    const binding = document.querySelector('input[name="binding"]:checked').value;
    
    const additionalOptions = Array.from(document.querySelectorAll('input[type="checkbox"]:checked'))
        .map(checkbox => checkbox.value);
    
    const basePrice = pricing.basePrice;
    const paperSizePrice = pricing.paperSize[paperSize];
    const printTypePrice = pricing.printType[printType];
    const duplexPrice = pricing.duplex[duplex];
    const bindingPrice = pricing.binding[binding];
    
    let additionalPrice = 0;
    additionalOptions.forEach(option => {
        additionalPrice += pricing.additional[option] || 0;
    });
    
    const totalPerPage = basePrice + paperSizePrice + printTypePrice + duplexPrice + bindingPrice + additionalPrice;
    return totalPerPage * currentQuantity * uploadedFiles.length;
}

function closeModal() {
    document.getElementById('orderModal').style.display = 'none';
}

// Order placement
function placeOrder() {
    // Close modal first
    closeModal();
    
    // Show loading state
    const confirmButton = document.querySelector('.confirm-button');
    const originalText = confirmButton.innerHTML;
    confirmButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    confirmButton.disabled = true;
    
    // Simulate order processing
    setTimeout(() => {
        showNotification('Order placed successfully! You will receive a confirmation email shortly.', 'success');
        
        // Reset form
        resetOrder();
        
        // Restore button
        confirmButton.innerHTML = originalText;
        confirmButton.disabled = false;
    }, 2000);
}

function resetOrder() {
    // Clear uploaded files
    uploadedFiles = [];
    document.getElementById('uploadedFiles').innerHTML = '';
    
    // Reset form options
    document.querySelector('input[name="paperSize"][value="A4"]').checked = true;
    document.querySelector('input[name="printType"][value="bw"]').checked = true;
    document.querySelector('input[name="duplex"][value="single"]').checked = true;
    document.querySelector('input[name="binding"][value="none"]').checked = true;
    document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
        checkbox.checked = false;
    });
    
    // Reset quantity
    currentQuantity = 1;
    document.getElementById('quantity').textContent = '1';
    
    // Reset pickup selection
    selectedPickup = null;
    document.querySelectorAll('.pickup-card').forEach(card => {
        card.classList.remove('selected');
    });
    document.getElementById('selectedPickup').innerHTML = `
        <i class="fas fa-map-marker-alt"></i>
        <span>No pickup point selected</span>
    `;
    
    // Update price
    updatePrice();
}

// Utility functions
function scrollToUpload() {
    document.getElementById('upload').scrollIntoView({ behavior: 'smooth' });
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        color: white;
        padding: 15px 20px;
        border-radius: 10px;
        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        display: flex;
        align-items: center;
        gap: 10px;
        font-weight: 500;
        max-width: 400px;
        animation: slideInRight 0.3s ease;
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Remove after 5 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

// Add CSS for notifications
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(notificationStyles);

// Mobile menu toggle (for future enhancement)
function toggleMobileMenu() {
    const navMenu = document.querySelector('.nav-menu');
    navMenu.classList.toggle('active');
}

// Add smooth scrolling behavior
document.documentElement.style.scrollBehavior = 'smooth';

// Add intersection observer for animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe elements for animation
document.addEventListener('DOMContentLoaded', () => {
    const animatedElements = document.querySelectorAll('.customization-card, .pickup-card, .file-item');
    animatedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
});
