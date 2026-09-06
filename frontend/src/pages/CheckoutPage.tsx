import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { ShoppingBag, Tag, Package, Loader2, MapPin, Truck, CreditCard, Banknote } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { orderApi, publicApi, addressApi } from '../lib/api';
import { CouponValidationResult } from '../types';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Textarea from '../components/ui/Textarea';
import Badge from '../components/ui/Badge';
import { toast } from 'sonner';

const loadRazorpay = () => {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export default function CheckoutPage() {
  const { user, accessToken, isAuthenticated } = useAuth();
  const { items, total, clearCart } = useCart();
  const { store } = useStore();
  const navigate = useNavigate();

  const [couponCode, setCouponCode] = useState('');
  const [couponResult, setCouponResult] = useState<CouponValidationResult | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [customerNote, setCustomerNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [orderType, setOrderType] = useState<'PICKUP' | 'DELIVERY'>('PICKUP');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'ONLINE'>('COD');
  
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [loadingAddresses, setLoadingAddresses] = useState(false);

  useEffect(() => {
    if (isAuthenticated && accessToken) {
      setLoadingAddresses(true);
      addressApi.getAddresses(accessToken)
        .then((res: any) => {
          setAddresses(res.addresses);
          const def = res.addresses.find((a: any) => a.isDefault) || res.addresses[0];
          if (def) setSelectedAddressId(def.id);
        })
        .catch(console.error)
        .finally(() => setLoadingAddresses(false));
    }
  }, [isAuthenticated, accessToken]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (items.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  const discount = couponResult?.discount || 0;
  const subtotal = total;
  const grandTotal = subtotal - discount; // tax computed server-side

  const handleValidateCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponResult(null);
    try {
      const result = await publicApi.validateCoupon({ code: couponCode, subtotal, storeSlug: store?.slug }, accessToken!) as CouponValidationResult;
      setCouponResult(result);
      toast.success(`Coupon applied! You save ₹${result.discount.toFixed(2)}`);
    } catch (err: any) {
      toast.error(err.message);
      setCouponResult(null);
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode('');
    setCouponResult(null);
  };

  const handlePlaceOrder = async () => {
    if (orderType === 'DELIVERY' && !selectedAddressId) {
      toast.error('Please select a delivery address');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        couponCode: couponResult ? couponCode : undefined,
        customerNote: customerNote || undefined,
        type: orderType,
        paymentMethod,
        addressId: orderType === 'DELIVERY' ? selectedAddressId : undefined,
        storeSlug: store?.slug,
      };

      const data: any = await orderApi.checkout(accessToken!, payload);
      const { order, razorpayOrderId } = data;

      if (paymentMethod === 'ONLINE' && razorpayOrderId) {
        const res = await loadRazorpay();
        if (!res) throw new Error('Razorpay SDK failed to load');

        const options = {
          key: import.meta.env.VITE_RAZORPAY_KEY_ID || '',
          amount: Math.round(order.grandTotal * 100),
          currency: 'INR',
          name: 'GroceryOS',
          description: `Order #${order.orderNumber}`,
          order_id: razorpayOrderId,
          handler: async function (response: any) {
            try {
              await orderApi.verifyPayment(accessToken!, {
                orderId: order.id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              clearCart();
              toast.success('Payment successful! Order placed.');
              navigate(`/order-confirmation/${order.id}`);
            } catch (err: any) {
              toast.error(err.message || 'Payment verification failed');
              // Still navigate, order is placed but payment failed
              clearCart();
              navigate(`/order-confirmation/${order.id}`);
            }
          },
          prefill: {
            name: user?.name,
            email: user?.email,
          },
          theme: { color: '#10b981' },
          modal: {
            ondismiss: function () {
              setSubmitting(false);
              toast.error('Payment cancelled');
              // Still clear cart as order is technically placed? Yes, to avoid duplicate placing.
              clearCart();
              navigate(`/order-confirmation/${order.id}`);
            }
          }
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.on('payment.failed', function (response: any) {
          toast.error(response.error.description);
        });
        rzp.open();
      } else {
        clearCart();
        toast.success('Order placed successfully!');
        navigate(`/order-confirmation/${order.id}`);
      }
    } catch (err: any) {
      toast.error(err.message);
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-24 pb-16">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-3xl font-display font-bold text-foreground mb-8">Checkout</h1>

          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              
              {/* Delivery / Pickup */}
              <div className="bg-card border border-border rounded-xl p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Truck className="w-5 h-5 text-primary-500" /> Fulfillment Method
                </h2>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <label className={`border rounded-xl p-4 flex flex-col items-center cursor-pointer transition-colors ${orderType === 'PICKUP' ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:bg-foreground/5'}`}>
                    <input type="radio" name="orderType" value="PICKUP" checked={orderType === 'PICKUP'} onChange={() => setOrderType('PICKUP')} className="sr-only" />
                    <Package className={`w-6 h-6 mb-2 ${orderType === 'PICKUP' ? 'text-primary-500' : 'text-foreground/50'}`} />
                    <span className="font-medium">Store Pickup</span>
                  </label>
                  <label className={`border rounded-xl p-4 flex flex-col items-center cursor-pointer transition-colors ${orderType === 'DELIVERY' ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:bg-foreground/5'}`}>
                    <input type="radio" name="orderType" value="DELIVERY" checked={orderType === 'DELIVERY'} onChange={() => setOrderType('DELIVERY')} className="sr-only" />
                    <Truck className={`w-6 h-6 mb-2 ${orderType === 'DELIVERY' ? 'text-primary-500' : 'text-foreground/50'}`} />
                    <span className="font-medium">Delivery</span>
                  </label>
                </div>

                {orderType === 'DELIVERY' && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-foreground/80 flex items-center gap-2">
                      <MapPin className="w-4 h-4" /> Delivery Address
                    </h3>
                    {loadingAddresses ? (
                      <div className="text-sm text-foreground/50">Loading addresses...</div>
                    ) : addresses.length > 0 ? (
                      <div className="space-y-2">
                        {addresses.map(addr => (
                          <label key={addr.id} className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer ${selectedAddressId === addr.id ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:bg-foreground/5'}`}>
                            <input type="radio" name="address" checked={selectedAddressId === addr.id} onChange={() => setSelectedAddressId(addr.id)} className="mt-1" />
                            <div>
                              <p className="font-medium text-sm">{addr.label} {addr.isDefault && <Badge variant="secondary" className="ml-2 text-[10px]">Default</Badge>}</p>
                              <p className="text-xs text-foreground/70">{addr.line1}, {addr.line2 ? `${addr.line2}, ` : ''}{addr.city}, {addr.postalCode}</p>
                            </div>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <div className="text-sm text-amber-500 bg-amber-500/10 p-3 rounded-lg">
                        You don't have any addresses saved. Please add one in your <button onClick={() => navigate('/account')} className="underline font-bold">Account Settings</button> before choosing delivery.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div className="bg-card border border-border rounded-xl p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-primary-500" /> Payment Method
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <label className={`border rounded-xl p-4 flex flex-col items-center cursor-pointer transition-colors ${paymentMethod === 'COD' ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:bg-foreground/5'}`}>
                    <input type="radio" name="paymentMethod" value="COD" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} className="sr-only" />
                    <Banknote className={`w-6 h-6 mb-2 ${paymentMethod === 'COD' ? 'text-primary-500' : 'text-foreground/50'}`} />
                    <span className="font-medium text-center">{orderType === 'PICKUP' ? 'Pay at Store' : 'Cash on Delivery'}</span>
                  </label>
                  <label className={`border rounded-xl p-4 flex flex-col items-center cursor-pointer transition-colors ${paymentMethod === 'ONLINE' ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:bg-foreground/5'}`}>
                    <input type="radio" name="paymentMethod" value="ONLINE" checked={paymentMethod === 'ONLINE'} onChange={() => setPaymentMethod('ONLINE')} className="sr-only" />
                    <CreditCard className={`w-6 h-6 mb-2 ${paymentMethod === 'ONLINE' ? 'text-primary-500' : 'text-foreground/50'}`} />
                    <span className="font-medium text-center">Pay Online</span>
                  </label>
                </div>
              </div>

              {/* Items summary */}
              <div className="bg-card border border-border rounded-xl p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-primary-500" /> Order Items
                </h2>
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.product.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary-500/10 overflow-hidden shrink-0 flex items-center justify-center">
                          {item.product.imageUrl
                            ? <img src={item.product.imageUrl} alt="" className="w-full h-full object-cover" />
                            : <Package className="w-5 h-5 text-primary-500/30" />}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{item.product.name}</p>
                          <p className="text-xs text-foreground/50">
                            ₹{Number(item.product.price).toFixed(2)} × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-sm">
                        ₹{(Number(item.product.price) * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Coupon */}
              <div className="bg-card border border-border rounded-xl p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Tag className="w-5 h-5 text-accent-500" /> Discount Code
                </h2>
                {couponResult ? (
                  <div className="flex items-center justify-between bg-green-500/10 rounded-lg p-3">
                    <div>
                      <Badge variant="success">{couponResult.coupon.code}</Badge>
                      <p className="text-sm text-green-700 dark:text-green-400 mt-1">
                        You save ₹{couponResult.discount.toFixed(2)}
                        {couponResult.coupon.description && ` — ${couponResult.coupon.description}`}
                      </p>
                    </div>
                    <button onClick={handleRemoveCoupon} className="text-sm text-red-500 hover:underline">Remove</button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="Enter coupon code"
                      className="flex-1"
                    />
                    <Button onClick={handleValidateCoupon} disabled={couponLoading || !couponCode.trim()} variant="secondary">
                      {couponLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Apply'}
                    </Button>
                  </div>
                )}
              </div>

              {/* Note */}
              <div className="bg-card border border-border rounded-xl p-6">
                <Textarea
                  label="Order Note (optional)"
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="Any special instructions..."
                  rows={3}
                />
              </div>
            </div>

            {/* Right: Summary */}
            <div className="lg:col-span-1">
              <div className="bg-card border border-border rounded-xl p-6 sticky top-24">
                <h2 className="text-lg font-display font-bold mb-4">Order Summary</h2>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-foreground/60">Subtotal</span>
                    <span className="font-mono">₹{subtotal.toFixed(2)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount</span>
                      <span className="font-mono">-₹{discount.toFixed(2)}</span>
                    </div>
                  )}
                  <p className="text-xs text-foreground/40">Tax will be calculated and added</p>
                </div>

                <hr className="my-4 border-border" />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span className="font-mono">₹{grandTotal.toFixed(2)}</span>
                </div>

                <div className="mt-4 p-3 bg-foreground/5 rounded-lg text-sm">
                  <p className="font-medium">{orderType === 'PICKUP' ? 'Pickup Order' : 'Delivery Order'}</p>
                  <p className="text-foreground/60 text-xs mt-1">Payment: {paymentMethod === 'ONLINE' ? 'Online Payment' : (orderType === 'PICKUP' ? 'Pay at Store' : 'Cash on Delivery')}</p>
                </div>

                <Button
                  onClick={handlePlaceOrder}
                  disabled={submitting || (orderType === 'DELIVERY' && addresses.length === 0)}
                  className="w-full mt-6"
                  size="lg"
                >
                  {submitting ? (
                    <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Processing...</>
                  ) : paymentMethod === 'ONLINE' ? (
                    'Pay & Place Order'
                  ) : (
                    'Place Order'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
