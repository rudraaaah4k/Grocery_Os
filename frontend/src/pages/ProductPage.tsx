import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, ShoppingCart, Truck, Clock, ShieldCheck, ChevronRight } from 'lucide-react';
import { publicApi, reviewApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Product, Review } from '../types';
import { useStore } from '../context/StoreContext';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { toast } from 'sonner';

export default function ProductPage() {
  const { slug } = useParams();
  const { isAuthenticated, accessToken } = useAuth();
  const { addItem } = useCart();
  
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  
  // Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const { store } = useStore();

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    publicApi.getProduct(slug, store?.slug)
      .then((res: any) => {
        setProduct(res.product);
        setRelated(res.related || []);
        setActiveImage(0);
        setQuantity(1);
        setShowReviewForm(false);
      })
      .catch(err => toast.error(err.message || 'Failed to load product'))
      .finally(() => setLoading(false));
  }, [slug, store?.slug]);

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen pt-24 pb-16 flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </main>
      </>
    );
  }

  if (!product) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen pt-24 pb-16 flex items-center justify-center flex-col">
          <h2 className="text-2xl font-display font-bold">Product Not Found</h2>
          <Link to="/">
            <Button className="mt-4">Back to Home</Button>
          </Link>
        </main>
      </>
    );
  }

  const images = product.images?.length > 0 ? product.images : (product.imageUrl ? [product.imageUrl] : []);
  const defaultVariant = product.variants?.[0];
  const hasStock = defaultVariant && (defaultVariant.inventory?.quantityInStock || 0) > 0;

  const handleAddToCart = () => {
    if (!hasStock || !defaultVariant) return;
    addItem(product, defaultVariant, quantity);
    toast.success(`Added ${quantity} ${product.unit}(s) to cart`);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) {
      toast.error('You must be logged in to review');
      return;
    }
    setSubmittingReview(true);
    try {
      const res: any = await reviewApi.createReview(accessToken, product.id, { rating, comment });
      toast.success('Review submitted successfully!');
      setShowReviewForm(false);
      // Optimistically update reviews
      setProduct({
        ...product,
        reviews: [res.review, ...(product.reviews || [])],
        _count: { ...product._count, reviews: (product._count?.reviews || 0) + 1 }
      });
      setRating(5);
      setComment('');
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const avgRating = product.reviews?.length 
    ? product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length 
    : 0;

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-24 pb-16">
        <div className="max-w-7xl mx-auto px-4">
          
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 text-sm text-foreground/60 mb-6">
            <Link to="/" className="hover:text-primary-500 transition-colors">Home</Link>
            <ChevronRight className="w-4 h-4" />
            {product.category && (
              <>
                <Link to={`/?category=${product.category.slug}`} className="hover:text-primary-500 transition-colors">
                  {product.category.name}
                </Link>
                <ChevronRight className="w-4 h-4" />
              </>
            )}
            <span className="text-foreground truncate">{product.name}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
            {/* Images */}
            <div className="space-y-4">
              <div className="aspect-square bg-surface border border-border rounded-2xl overflow-hidden flex items-center justify-center">
                {images.length > 0 ? (
                  <img src={images[activeImage]} alt={product.name} className="w-full h-full object-contain p-8" />
                ) : (
                  <div className="w-32 h-32 bg-foreground/5 rounded-full flex items-center justify-center">
                    <span className="text-4xl text-foreground/20">?</span>
                  </div>
                )}
              </div>
              {images.length > 1 && (
                <div className="flex gap-4 overflow-x-auto pb-2">
                  {images.map((img, i) => (
                    <button 
                      key={i} 
                      onClick={() => setActiveImage(i)}
                      className={`w-20 h-20 shrink-0 border-2 rounded-xl overflow-hidden transition-all ${activeImage === i ? 'border-primary-500' : 'border-border hover:border-primary-500/50'}`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Details */}
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  {product.isFeatured && <Badge variant="accent">Featured</Badge>}
                  {product.compareAtPrice && product.compareAtPrice > product.price && (
                    <Badge variant="danger">
                      {Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)}% OFF
                    </Badge>
                  )}
                </div>
                <h1 className="text-3xl lg:text-4xl font-display font-bold text-foreground">{product.name}</h1>
                <p className="text-foreground/60 mt-1">{product.unit} {product.sku ? `· SKU: ${product.sku}` : ''}</p>
                
                {product._count?.reviews !== undefined && product._count.reviews > 0 && (
                  <div className="flex items-center gap-2 mt-3">
                    <div className="flex text-yellow-400">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-4 h-4 ${i < Math.round(avgRating) ? 'fill-current' : 'text-foreground/20'}`} />
                      ))}
                    </div>
                    <span className="text-sm font-medium">{avgRating.toFixed(1)}</span>
                    <a href="#reviews" className="text-sm text-primary-500 hover:underline">
                      ({product._count.reviews} reviews)
                    </a>
                  </div>
                )}
              </div>

              <div className="flex items-end gap-3">
                <span className="text-4xl font-mono font-bold text-foreground">₹{Number(product.price).toFixed(2)}</span>
                {product.compareAtPrice && (
                  <span className="text-lg text-foreground/40 line-through mb-1">
                    ₹{Number(product.compareAtPrice).toFixed(2)}
                  </span>
                )}
              </div>

              <div className="py-6 border-y border-border space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex-1 max-w-[150px]">
                    <label className="block text-sm font-medium text-foreground mb-1.5">Quantity</label>
                    <div className="flex items-center border border-border rounded-lg bg-surface">
                      <button 
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        disabled={quantity <= 1}
                        className="w-10 h-10 flex items-center justify-center text-foreground/60 hover:bg-foreground/5 hover:text-foreground disabled:opacity-50 transition-colors"
                      >
                        -
                      </button>
                      <input 
                        type="number" 
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, Math.min(Number(e.target.value) || 1, defaultVariant?.inventory?.quantityInStock || 99)))}
                        className="flex-1 w-full text-center bg-transparent border-x border-border h-10 focus:outline-none"
                      />
                      <button 
                        onClick={() => setQuantity(Math.min(quantity + 1, defaultVariant?.inventory?.quantityInStock || 99))}
                        disabled={quantity >= (defaultVariant?.inventory?.quantityInStock || 99)}
                        className="w-10 h-10 flex items-center justify-center text-foreground/60 hover:bg-foreground/5 hover:text-foreground disabled:opacity-50 transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-foreground/60 mb-2 invisible">Add</p>
                    <Button 
                      onClick={handleAddToCart}
                      disabled={!hasStock}
                      className="w-full gap-2 h-10"
                    >
                      <ShoppingCart className="w-5 h-5" />
                      {hasStock ? 'Add to Cart' : 'Out of Stock'}
                    </Button>
                  </div>
                </div>
                {!hasStock && (
                  <p className="text-red-500 text-sm">This item is currently out of stock.</p>
                )}
                {hasStock && defaultVariant && (defaultVariant.inventory?.quantityInStock || 0) < 5 && (
                  <p className="text-amber-500 text-sm">Only {defaultVariant.inventory?.quantityInStock} left in stock - order soon.</p>
                )}
              </div>

              {product.description && (
                <div>
                  <h3 className="font-display font-semibold mb-2">About this product</h3>
                  <div className="text-foreground/70 text-sm leading-relaxed whitespace-pre-wrap">
                    {product.description}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-foreground/5 text-sm">
                  <Truck className="w-5 h-5 text-primary-500" />
                  <span>Available for Delivery & Pickup</span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-foreground/5 text-sm">
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                  <span>Quality Assured</span>
                </div>
              </div>
            </div>
          </div>

          {/* Related Products */}
          {related.length > 0 && (
            <div className="mt-20 pt-10 border-t border-border">
              <h2 className="text-2xl font-display font-bold mb-6">You might also like</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 lg:gap-6">
                {related.map(p => (
                  <Link key={p.id} to={`/products/${p.slug}`} className="group bg-surface border border-border rounded-2xl p-4 hover:border-primary-500/30 transition-all flex flex-col">
                    <div className="aspect-square bg-white rounded-xl mb-4 p-4 overflow-hidden">
                      <img 
                        src={p.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=800'} 
                        alt={p.name}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="flex-1 flex flex-col">
                      <h3 className="font-semibold text-foreground line-clamp-2 mb-1 group-hover:text-primary-500 transition-colors">{p.name}</h3>
                      <p className="text-xs text-foreground/60 mb-3">{p.unit}</p>
                      <div className="mt-auto flex items-center justify-between">
                        <span className="font-mono font-bold">₹{Number(p.price).toFixed(2)}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Reviews */}
          <div id="reviews" className="mt-20 pt-10 border-t border-border max-w-4xl">
            <div className="flex items-end justify-between mb-8">
              <div>
                <h2 className="text-2xl font-display font-bold">Customer Reviews</h2>
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex text-yellow-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`w-5 h-5 ${i < Math.round(avgRating) ? 'fill-current' : 'text-foreground/20'}`} />
                    ))}
                  </div>
                  <span className="font-medium text-lg">{avgRating.toFixed(1)}</span>
                  <span className="text-foreground/50">out of 5 ({product._count?.reviews || 0} reviews)</span>
                </div>
              </div>
              {isAuthenticated && !showReviewForm && (
                <Button onClick={() => setShowReviewForm(true)}>Write a Review</Button>
              )}
            </div>

            {showReviewForm && (
              <form onSubmit={submitReview} className="bg-surface border border-border rounded-2xl p-6 mb-8">
                <h3 className="font-display font-semibold text-lg mb-4">Write a Review</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Rating</label>
                    <div className="flex gap-2">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <button 
                          key={i}
                          type="button"
                          onClick={() => setRating(i + 1)}
                          className="focus:outline-none"
                        >
                          <Star className={`w-8 h-8 ${i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-foreground/20 hover:text-yellow-400/50 transition-colors'}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Review (Optional)</label>
                    <textarea 
                      rows={3}
                      value={comment}
                      onChange={e => setComment(e.target.value)}
                      placeholder="What did you like or dislike about this product?"
                      className="w-full bg-background border border-border rounded-xl px-4 py-2.5 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors text-sm"
                    />
                  </div>
                  <div className="flex justify-end gap-3">
                    <Button type="button" variant="ghost" onClick={() => setShowReviewForm(false)}>Cancel</Button>
                    <Button type="submit" disabled={submittingReview}>
                      {submittingReview ? 'Submitting...' : 'Submit Review'}
                    </Button>
                  </div>
                </div>
              </form>
            )}

            <div className="space-y-6">
              {product.reviews && product.reviews.length > 0 ? (
                product.reviews.map(review => (
                  <div key={review.id} className="border-b border-border pb-6 last:border-0">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary-500/10 text-primary-500 flex items-center justify-center font-bold">
                          {review.user?.avatarUrl ? (
                            <img src={review.user.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
                          ) : (
                            review.user?.name.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{review.user?.name}</p>
                          <p className="text-xs text-foreground/50">{new Date(review.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex text-yellow-400">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'fill-current' : 'text-foreground/20'}`} />
                        ))}
                      </div>
                    </div>
                    {review.comment && (
                      <p className="text-foreground/80 text-sm leading-relaxed">{review.comment}</p>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-10 bg-foreground/5 rounded-2xl">
                  <p className="text-foreground/60">No reviews yet. Be the first to review this product!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
