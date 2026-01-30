// Cart functionality
class CartManager {
    constructor() {
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        // Add to cart buttons
        document.querySelectorAll('.add-to-cart-btn').forEach(button => {
            button.addEventListener('click', (e) => this.handleAddToCart(e));
        });

        // Checkout form
        const checkoutForm = document.getElementById('checkout-form');
        if (checkoutForm) {
            checkoutForm.addEventListener('submit', (e) => this.handleCheckoutSubmit(e));
        }

        // Quantity controls in product detail
        const increaseBtn = document.getElementById('increase-quantity');
        const decreaseBtn = document.getElementById('decrease-quantity');
        if (increaseBtn && decreaseBtn) {
            increaseBtn.addEventListener('click', () => this.handleQuantityChange('increase'));
            decreaseBtn.addEventListener('click', () => this.handleQuantityChange('decrease'));
        }
    }

    async handleAddToCart(event) {
        const button = event.currentTarget;
        const productId = button.dataset.productId;
        const isAuthenticated = button.dataset.isAuthenticated === 'true';
        const loginUrl = button.dataset.loginUrl || '/accounts/login/';
        const addToCartUrl = button.dataset.addToCartUrl?.replace('0', productId) || `/add-to-cart/${productId}/`;
        const quantity = document.getElementById('quantity')?.value || 1;

        // Check authentication
        if (!isAuthenticated) {
            this.showToast('Please log in to add items to your cart', 'error');
            setTimeout(() => window.location.href = loginUrl, 2000);
            return;
        }

        // Save original button state
        const originalHTML = button.innerHTML;
        button.disabled = true;
        button.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span>';

        try {
            const response = await fetch(addToCartUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.getCSRFToken(),
                },
                body: JSON.stringify({ 
                    product_id: productId,
                    quantity: quantity 
                }),
                credentials: 'same-origin'
            });

            if (response.redirected) {
                window.location.href = response.url;
                return;
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to add to cart');
            }

            // Success handling
            button.innerHTML = '<i class="fas fa-check"></i> Added!';
            this.showToast('Product added to cart successfully!');
            this.updateCartCount(data.cart_total || 0);
            
        } catch (error) {
            console.error('Add to cart error:', error);
            button.innerHTML = '<i class="fas fa-exclamation-circle"></i> Error';
            this.showToast(error.message || 'Could not add to cart', 'error');
        } finally {
            // Reset button after delay
            setTimeout(() => {
                button.innerHTML = originalHTML;
                button.disabled = false;
            }, 1500);
        }
    }

    handleCheckoutSubmit(event) {
        const button = event.currentTarget.querySelector('button[type="submit"]');
        button.classList.add('loading');
        button.disabled = true;
    }

    handleQuantityChange(action) {
        const quantityInput = document.getElementById('quantity');
        const currentValue = parseInt(quantityInput.value);
        const maxValue = parseInt(quantityInput.max);

        if (action === 'increase' && currentValue < maxValue) {
            quantityInput.value = currentValue + 1;
        } else if (action === 'decrease' && currentValue > 1) {
            quantityInput.value = currentValue - 1;
        }
    }

    updateCartCount(count) {
        const cartCountElements = document.querySelectorAll('.cart-count');
        cartCountElements.forEach(element => {
            element.textContent = count;
            element.classList.add('animate__animated', 'animate__bounce');
            setTimeout(() => {
                element.classList.remove('animate__animated', 'animate__bounce');
            }, 1000);
        });
    }

    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast-notification ${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    getCSRFToken() {
        const csrfInput = document.querySelector('[name=csrfmiddlewaretoken]');
        return csrfInput ? csrfInput.value : '';
    }
}

// Initialize cart functionality when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new CartManager();
}); 