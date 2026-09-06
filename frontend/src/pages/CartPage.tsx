import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, ArrowLeft, Package } from 'lucide-react';
import { useCart } from '../context/CartContext';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Button from '../components/ui/Button';

export default function CartPage() {
  const { items, itemCount, total, updateQuantity, removeItem, clearCart } = useCart();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-background pt-24 pb-16">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-primary-500/10 flex items-center justify-center">
              <ShoppingCart className="w-12 h-12 text-primary-500/40" />
            </div>
            <h1 className="text-2xl font-display font-bold text-foreground mb-2">Your cart is empty</h1>
            <p className="text-foreground/60 mb-6">Add some products to get started!</p>
            <Link to="/">
              <Button><ArrowLeft className="w-4 h-4 mr-2" /> Browse Products</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-24 pb-16">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-3xl font-display font-bold text-foreground mb-8">Shopping Cart</h1>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => (
                <div key={item.variant.id} className="bg-card border border-border rounded-xl p-4 flex gap-4">
                  <div className="w-20 h-20 rounded-lg bg-primary-500/10 overflow-hidden shrink-0 flex items-center justify-center">
                    {item.product.imageUrl
                      ? <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" />
                      : <Package className="w-8 h-8 text-primary-500/30" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium text-foreground truncate">{item.product.name}</h3>
                        <p className="text-xs text-foreground/50">{item.variant.name}</p>
                        <p className="text-sm text-foreground/50 mt-0.5">
                          ₹{Number(item.variant.price || item.product.price).toFixed(2)} / {item.product.unit}
                        </p>
                      </div>
                      <button
                        onClick={() => removeItem(item.variant.id)}
                        className="p-1.5 rounded-md hover:bg-red-500/10 text-foreground/40 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.variant.id, item.quantity - 1)}
                          className="w-8 h-8 rounded-lg border border-border flex items-center justify-center hover:bg-foreground/5 transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-10 text-center font-mono font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.variant.id, item.quantity + 1)}
                          className="w-8 h-8 rounded-lg border border-border flex items-center justify-center hover:bg-foreground/5 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="font-mono font-bold text-foreground">
                        ₹{(Number(item.variant.price || item.product.price) * item.quantity).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}

              <button
                onClick={clearCart}
                className="text-sm text-foreground/50 hover:text-red-500 transition-colors"
              >
                Clear cart
              </button>
            </div>

            {/* Summary */}
            <div className="lg:col-span-1">
              <div className="bg-card border border-border rounded-xl p-6 sticky top-24">
                <h2 className="text-lg font-display font-bold mb-4">Order Summary</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-foreground/60">{itemCount} item{itemCount !== 1 ? 's' : ''}</span>
                    <span className="font-mono">₹{total.toFixed(2)}</span>
                  </div>
                </div>
                <hr className="my-4 border-border" />
                <div className="flex justify-between font-bold">
                  <span>Subtotal</span>
                  <span className="font-mono">₹{total.toFixed(2)}</span>
                </div>
                <p className="text-xs text-foreground/40 mt-1">Tax and discounts calculated at checkout</p>

                <Button onClick={() => navigate('/checkout')} className="w-full mt-6">
                  Proceed to Checkout <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
                <Link to="/" className="block text-center text-sm text-primary-500 hover:underline mt-3">
                  Continue Shopping
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
