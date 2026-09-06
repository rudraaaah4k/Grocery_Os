import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Package, ArrowRight, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { orderApi } from '../lib/api';
import { Order } from '../types';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';

export default function OrderConfirmation() {
  const { id } = useParams<{ id: string }>();
  const { accessToken } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || !accessToken) return;
    (async () => {
      try {
        const data: any = await orderApi.getMyOrder(accessToken, id);
        setOrder(data.order);
      } catch {
        // Ignore — will show generic message
      } finally {
        setLoading(false);
      }
    })();
  }, [id, accessToken]);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-24 pb-16">
        <div className="max-w-2xl mx-auto px-4">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="text-center">
              {/* Success header */}
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-500/10 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-green-500" />
              </div>
              <h1 className="text-3xl font-display font-bold text-foreground mb-2">Order Placed! 🎉</h1>
              <p className="text-foreground/60 mb-8">Thank you for your order. We'll get it ready for you.</p>

              {order && (
                <div className="bg-card border border-border rounded-xl p-6 text-left space-y-5">
                  {/* Order header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-foreground/50">Order Number</p>
                      <p className="font-mono font-bold text-lg">{order.orderNumber}</p>
                    </div>
                    <Badge variant="warning">
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {order.status}</span>
                    </Badge>
                  </div>

                  <hr className="border-border" />

                  {/* Items */}
                  <div>
                    <h3 className="text-sm font-semibold mb-3">Items</h3>
                    <div className="space-y-2">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between py-1.5">
                          <div className="flex items-center gap-2">
                            <Package className="w-4 h-4 text-foreground/30" />
                            <span className="text-sm">{item.productName}</span>
                            <span className="text-xs text-foreground/40">×{item.quantity}</span>
                          </div>
                          <span className="font-mono text-sm">₹{Number(item.lineTotal).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <hr className="border-border" />

                  {/* Totals */}
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-foreground/60">Subtotal</span>
                      <span className="font-mono">₹{Number(order.subtotal).toFixed(2)}</span>
                    </div>
                    {Number(order.discountTotal) > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>Discount</span>
                        <span className="font-mono">-₹{Number(order.discountTotal).toFixed(2)}</span>
                      </div>
                    )}
                    {Number(order.taxTotal) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-foreground/60">Tax</span>
                        <span className="font-mono">₹{Number(order.taxTotal).toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold pt-1.5 border-t border-border">
                      <span>Grand Total</span>
                      <span className="font-mono">₹{Number(order.grandTotal).toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="text-xs text-foreground/50">
                    <p>Type: {order.type} · Payment: {order.paymentMethod || 'COD'}</p>
                    <p>Placed: {new Date(order.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              )}

              <div className="flex gap-4 justify-center mt-8">
                <Link to="/account">
                  <Button variant="secondary">View My Orders</Button>
                </Link>
                <Link to="/">
                  <Button>Continue Shopping <ArrowRight className="w-4 h-4 ml-2" /></Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
