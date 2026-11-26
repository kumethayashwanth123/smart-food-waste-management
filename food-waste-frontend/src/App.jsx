
import { useEffect, useState } from 'react';
import './index.css';
import LocationPicker from './LocationPicker';

const API = 'http://localhost:8081/api/food';

const slides = [
  {
    image:'https://media.istockphoto.com/id/1060352206/photo/donate-food-to-hungry-people-concept-of-poverty-and-hunger.jpg?s=612x612&w=0&k=20&c=BB37IPajPeKo8fsJ3m7z2TOUmCbD0nnJo79ZXBg89sM=',
    title: 'Share Food.',

  },
  {
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1600&q=85',
    title: 'Share Food. Spread Happiness.',
    subtitle: 'Every meal shared can make a difference.',
  },
  {
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=1600&q=85',
    title: 'Good Food Should Never Go to Waste.',
    subtitle: 'Share surplus food with people who need it.',
  },
  {
    image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1600&q=85',
    title: 'Together, We Can Make an Impact.',
    subtitle: 'Join our community and make a difference.',
  },
];

const emptyForm = {
  foodName: '',
  quantity: '',
  donorType: 'HOME',
  donorName: '',
  phoneNumber: '',
  location: '',
  expiryTime: '',
  latitude: null,
  longitude: null,
};

function isExpired(food) {
  if (!food.expiryTime) return false;

  const expiry = new Date(food.expiryTime);

  return (
    !Number.isNaN(expiry.getTime()) &&
    expiry.getTime() <= Date.now()
  );
}

function App() {
  const [foods, setFoods] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  // Hero slider state
  const [activeSlide, setActiveSlide] = useState(0);

  // Partial claim states
  const [claimFoodId, setClaimFoodId] = useState(null);
  const [claimQuantity, setClaimQuantity] = useState(1);
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [claimLoading, setClaimLoading] = useState(false);

  // Automatically move slider every 5 seconds
  useEffect(() => {
    const sliderTimer = setInterval(() => {
      setActiveSlide((previous) =>
        (previous + 1) % slides.length
      );
    }, 5000);

    return () => clearInterval(sliderTimer);
  }, []);

  // Load food from Spring Boot
  const loadFoods = async () => {
    try {
      const response = await fetch(API);

      if (!response.ok) {
        throw new Error('Unable to load food listings');
      }

      const data = await response.json();
      setFoods(data);
      setError('');
    } catch {
      setError(
        'Could not connect to Spring Boot. Please check the backend.'
      );
    }
  };

  // Load initially and refresh every 30 seconds
  useEffect(() => {
    loadFoods();

    const timer = setInterval(loadFoods, 30000);

    return () => clearInterval(timer);
  }, []);

  // Handle add-food form changes
  const handleChange = (event) => {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  // Add new food listing
  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');

    if (
      form.latitude === null ||
      form.longitude === null
    ) {
      setError('Please select the pickup point on the map.');
      return;
    }

    if (
      !form.expiryTime ||
      new Date(form.expiryTime).getTime() <= Date.now()
    ) {
      setError('Please choose a future expiry date and time.');
      return;
    }

    if (Number(form.quantity) <= 0) {
      setError('Quantity must be greater than zero.');
      return;
    }

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...form,
          quantity: Number(form.quantity),
          status: 'AVAILABLE',
        }),
      });

      if (!response.ok) {
        throw new Error('Unable to save food');
      }

      setMessage('Food listing added successfully!');
      setForm({ ...emptyForm });
      setShowForm(false);

      await loadFoods();
    } catch {
      setError(
        'Could not add food. Check your Spring Boot API and FoodListing fields.'
      );
    }
  };

  // Claim a selected quantity of food
  const handleClaimFood = async (food) => {
    const availableQty = Number(
      food.availableQuantity ?? food.quantity
    );

    if (!recipientName.trim()) {
      setError('Please enter your name.');
      return;
    }

    if (!/^[0-9]{10}$/.test(recipientPhone)) {
      setError('Enter a valid 10-digit phone number.');
      return;
    }

    if (
      claimQuantity === '' ||
      Number(claimQuantity) < 1 ||
      Number(claimQuantity) > availableQty
    ) {
      setError(`Choose between 1 and ${availableQty} meals.`);
      return;
    }

    if (isExpired(food)) {
      setError('This food listing has expired.');
      await loadFoods();
      return;
    }

    setClaimLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await fetch(`${API}/${food.id}/claim`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipientName: recipientName.trim(),
          phoneNumber: recipientPhone,
          quantity: Number(claimQuantity),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to claim food'
        );
      }

      setMessage(
        `Successfully claimed ${claimQuantity} meal(s) of ${food.foodName}!`
      );

      setClaimFoodId(null);
      setClaimQuantity(1);
      setRecipientName('');
      setRecipientPhone('');

      await loadFoods();
    } catch (err) {
      setError(err.message || 'Failed to claim food.');
    } finally {
      setClaimLoading(false);
    }
  };

  // Hide expired food
  const activeFoods = foods.filter(
    (food) => !isExpired(food)
  );

  // Search food, donor and location
  const filteredFoods = activeFoods.filter((food) =>
    `${food.foodName || ''} ${food.location || ''} ${
      food.donorName || ''
    } ${food.donorType || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Dashboard statistics
  const available = activeFoods.filter(
    (food) =>
      food.status === 'AVAILABLE' &&
      Number(food.availableQuantity ?? food.quantity) > 0
  ).length;

  const claimed = activeFoods.filter(
    (food) => food.status === 'CLAIMED'
  ).length;

  // Slider navigation
  const nextSlide = () => {
    setActiveSlide((previous) =>
      (previous + 1) % slides.length
    );
  };

  const previousSlide = () => {
    setActiveSlide((previous) =>
      (previous - 1 + slides.length) % slides.length
    );
  };

  return (
    <div className="app-shell">
      
<aside className="sidebar">
  <div className="brand">
    <div className="brand-icon">♻</div>
    <div>
      <strong>FoodShare</strong>
      <small>Waste less. Share more.</small>
    </div>
  </div>

  <p className="nav-heading">WORKSPACE</p>

 <div
  className="nav-item active"
  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
>
  <span>▦</span> Dashboard
</div>

  <div
    className="nav-item"
    onClick={() =>
      document.getElementById('food-listings')?.scrollIntoView({
        behavior: 'smooth',
      })
    }
  >
    <span>🍱</span> Browse Food
  </div>

  <div
  className="nav-item"
  onClick={() => {
    setShowForm(true);
    setError('');
    setMessage('');

    setTimeout(() => {
      document.getElementById('donate-food-form')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 100);
  }}
>
  <span>＋</span> Donate Food
</div>

  <div
    className="nav-item"
    onClick={() =>
      document.getElementById('community-impact')?.scrollIntoView({
        behavior: 'smooth',
      })
    }
  >
    <span>♡</span> Community Impact
  </div>

  <p className="nav-heading about-heading">ABOUT</p>

  <div
    className="nav-item"
    onClick={() =>
      document.getElementById('about-foodshare')?.scrollIntoView({
        behavior: 'smooth',
      })
    }
  >
    <span>🌱</span> Our Mission
  </div>

  <div className="sidebar-note">
    <span className="sidebar-note-icon">🌿</span>
    <strong>Small actions, big impact.</strong>
    <p>
      Every shared meal is a step towards less food waste.
    </p>
    <div className="sidebar-note-bottom">
      Together for a better tomorrow.
    </div>
  </div>

  <div className="sidebar-footer">
    <span>♻</span> FoodShare Community
  </div>
</aside>


      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">FOOD WASTE MANAGEMENT</p>
            <h1>Dashboard</h1>
          </div>

          <button
            className="primary-btn"
            onClick={() => {
              setShowForm(!showForm);
              setMessage('');
              setError('');
            }}
          >
            + Add food
          </button>
        </header>

        {/* NEW: FOODSHARE HERO SLIDER */}
        <section className="hero-slider">
          {slides.map((slide, index) => (
            <div
              className={`hero-slide ${
                activeSlide === index ? 'active' : ''
              }`}
              key={index}
              style={{
                backgroundImage: `url("${slide.image}")`,
              }}
            >
              <div className="hero-overlay">
                <div className="hero-text">
                  <span className="hero-tag">
                    FOODSHARE COMMUNITY
                  </span>

                  <h2>{slide.title}</h2>

                  <p>{slide.subtitle}</p>

                  <button
                    className="hero-button"
                    onClick={() => {
                      setShowForm(true);
                      setError('');
                      setMessage('');
                    }}
                  >
                    Share Food&nbsp; →
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Previous slide */}
          <button
            className="slider-arrow slider-prev"
            onClick={previousSlide}
            aria-label="Previous slide"
          >
            ‹
          </button>

          {/* Next slide */}
          <button
            className="slider-arrow slider-next"
            onClick={nextSlide}
            aria-label="Next slide"
          >
            ›
          </button>

          {/* Slider dots */}
          <div className="slider-dots">
            {slides.map((_, index) => (
              <button
                key={index}
                className={`slider-dot ${
                  activeSlide === index ? 'active' : ''
                }`}
                onClick={() => setActiveSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </section>

        {/* Dashboard statistics */}
        <section className="stats-grid">
          <article className="stat-card">
            <span className="stat-icon green">♧</span>
            <p>Active food listings</p>
            <h2>{activeFoods.length}</h2>
            <small>Excludes expired food</small>
          </article>

          <article className="stat-card">
            <span className="stat-icon orange">◷</span>
            <p>Available food</p>
            <h2>{available}</h2>
            <small>Waiting to be claimed</small>
          </article>

          <article className="stat-card">
            <span className="stat-icon blue">✓</span>
            <p>Claimed food</p>
            <h2>{claimed}</h2>
            <small>Fully claimed listings</small>
          </article>
        </section>

        {/* Add food form */}
        {showForm && (
          <section className="panel" id="food-listings">
            <div className="section-heading">
              <div>
                <h2>Add a food listing</h2>
                <p>Enter your food and pickup details.</p>
              </div>

              <button
                className="close-btn"
                type="button"
                onClick={() => setShowForm(false)}
              >
                ✕
              </button>
            </div>

            <form className="food-form" onSubmit={handleSubmit}>
              <label>
                Donor Type
                <select
                  name="donorType"
                  value={form.donorType}
                  onChange={handleChange}
                  required
                >
                  <option value="HOME">Home</option>
                  <option value="RESTAURANT">Restaurant</option>
                  <option value="FUNCTION">Wedding / Function</option>
                  <option value="OFFICE">Office</option>
                  <option value="COLLEGE">College / School</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>

              <label>
                Donor Name
                <input
                  name="donorName"
                  placeholder="Person or organization name"
                  value={form.donorName}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Donor Phone Number
                <input
                  name="phoneNumber"
                  type="tel"
                  placeholder="Enter phone number"
                  value={form.phoneNumber}
                  onChange={handleChange}
                  pattern="[+]?[0-9]{10,15}"
                  title="Enter 10 to 15 digits, optionally starting with +"
                  required
                />
              </label>

              <label>
                Food Name
                <input
                  name="foodName"
                  placeholder="e.g. Vegetable Rice"
                  value={form.foodName}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Quantity (meals or portions)
                <input
                  name="quantity"
                  type="number"
                  min="1"
                  placeholder="e.g. 25"
                  value={form.quantity}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Pickup Address
                <input
                  name="location"
                  placeholder="House/shop, area, city"
                  value={form.location}
                  onChange={handleChange}
                  required
                />
              </label>

              <div style={{ gridColumn: '1 / -1' }}>
                <h3>Select Pickup Point on Map</h3>
                <p>
                  Click the map or drag the marker to the exact
                  pickup point.
                </p>

                <LocationPicker
                  onLocationSelect={({ latitude, longitude }) =>
                    setForm((previous) => ({
                      ...previous,
                      latitude,
                      longitude,
                    }))
                  }
                />

                {form.latitude !== null &&
                  form.longitude !== null && (
                    <p>
                      Selected: {form.latitude.toFixed(5)},
                      {' '}{form.longitude.toFixed(5)}
                    </p>
                  )}
              </div>

              <label>
                Expiry Date and Time
                <input
                  name="expiryTime"
                  type="datetime-local"
                  value={form.expiryTime}
                  onChange={handleChange}
                  min={
                    new Date(
                      Date.now() -
                      new Date().getTimezoneOffset() * 60000
                    )
                      .toISOString()
                      .slice(0, 16)
                  }
                  required
                />
              </label>

              <button
                className="primary-btn full-width"
                type="submit"
              >
                Save Food Listing
              </button>
            </form>
          </section>
        )}

        {message && <p className="notice">{message}</p>}
        {error && <p className="error-message">{error}</p>}

        {/* Food listings */}
        <section className="panel listings-panel">
          <div className="section-heading">
            <div>
              <h2>Food Listings</h2>
              <p>
                Explore shared surplus food and contact donors.
              </p>
            </div>

            <span className="count-badge">
              {filteredFoods.length} listings
            </span>
          </div>

          <input
            className="search-input"
            placeholder="Search by food, donor or location..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {filteredFoods.length === 0 ? (
            <div className="empty-state">
              <span>🍃</span>
              <h3>No active food listings found</h3>
              <p>
                Expired food is hidden. Try another search or add
                a new food listing.
              </p>
            </div>
          ) : (
            <div className="food-grid">
              {filteredFoods.map((food) => {
                const remaining = Number(
                  food.availableQuantity ?? food.quantity
                );

                const coordinatesAvailable =
                  food.latitude != null &&
                  food.longitude != null &&
                  Number.isFinite(Number(food.latitude)) &&
                  Number.isFinite(Number(food.longitude));

                const directionsUrl = coordinatesAvailable
                  ? `https://www.google.com/maps/dir/?api=1&destination=${food.latitude},${food.longitude}`
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(food.location || '')}`;

                const phone = String(food.phoneNumber || '')
                  .trim()
                  .replace(/[^\d+]/g, '');

                return (
                  <article className="food-card" key={food.id}>
                    <div className="food-card-top">
                      <span className="food-emoji">🥗</span>

                      <span
                        className={`status ${
                          food.status === 'CLAIMED'
                            ? 'claimed'
                            : 'available'
                        }`}
                      >
                        {food.status || 'AVAILABLE'}
                      </span>
                    </div>

                    <h3>{food.foodName}</h3>

                    <p className="restaurant-name">
                      {food.donorName || 'Community donor'}
                      {' · '}
                      {food.donorType || 'Donor type not provided'}
                    </p>

                    <div className="food-detail">
                      <span>♧</span>
                      <span>
                        Total: {food.quantity} | Remaining: {remaining}
                      </span>
                    </div>

                    <div className="food-detail">
                      <span>⌖</span>
                      <span>
                        {food.location || 'Location not provided'}
                      </span>
                    </div>

                    <div className="food-detail">
                      <span>◷</span>
                      <span>
                        Expires:{' '}
                        {food.expiryTime
                          ? new Date(food.expiryTime).toLocaleString()
                          : 'Not provided'}
                      </span>
                    </div>

                    {/* Contact donor */}
                    {phone && (
                      <a
                        className="status-btn"
                        href={`tel:${phone}`}
                        style={{
                          display: 'block',
                          textAlign: 'center',
                          textDecoration: 'none',
                          marginTop: '12px',
                        }}
                      >
                        ☎ Contact Donor
                      </a>
                    )}

                    {/* Directions */}
                    <a
                      className="status-btn"
                      href={directionsUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'block',
                        textAlign: 'center',
                        textDecoration: 'none',
                        marginTop: '8px',
                      }}
                    >
                      📍 Get Directions
                    </a>

                    {/* Claim food button */}
                    {remaining > 0 &&
                      food.status !== 'CLAIMED' && (
                        <>
                          <button
                            className="status-btn"
                            onClick={() => {
                              setClaimFoodId(food.id);
                              setClaimQuantity(1);
                              setRecipientName('');
                              setRecipientPhone('');
                              setError('');
                              setMessage('');
                            }}
                          >
                            🍱 Claim Food
                          </button>

                          {/* Partial claim form */}
                          {claimFoodId === food.id && (
                            <div className="claim-form">
                              <h4>Claim your meals</h4>

                              <label>
                                Number of meals you need
                                <input
                                  type="number"
                                  min="1"
                                  max={remaining}
                                  value={claimQuantity}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    setClaimQuantity(
                                      value === ''
                                        ? ''
                                        : Number(value)
                                    );
                                  }}
                                />
                              </label>

                              <p>
                                Available: {remaining} meals
                              </p>

                              <label>
                                Your name
                                <input
                                  type="text"
                                  placeholder="Enter your name"
                                  value={recipientName}
                                  onChange={(e) =>
                                    setRecipientName(e.target.value)
                                  }
                                />
                              </label>

                              <label>
                                Your phone number
                                <input
                                  type="tel"
                                  placeholder="10-digit mobile number"
                                  maxLength={10}
                                  value={recipientPhone}
                                  onChange={(e) =>
                                    setRecipientPhone(
                                      e.target.value.replace(/\D/g, '')
                                    )
                                  }
                                />
                              </label>

                              <button
                                className="primary-btn full-width"
                                disabled={
                                  claimLoading ||
                                  !recipientName.trim() ||
                                  !/^[0-9]{10}$/.test(
                                    recipientPhone
                                  ) ||
                                  claimQuantity === '' ||
                                  Number(claimQuantity) < 1 ||
                                  Number(claimQuantity) > remaining
                                }
                                onClick={() =>
                                  handleClaimFood(food)
                                }
                              >
                                {claimLoading
                                  ? 'Claiming...'
                                  : 'Confirm Claim'}
                              </button>

                              <button
                                className="close-btn"
                                type="button"
                                onClick={() => {
                                  setClaimFoodId(null);
                                  setClaimQuantity(1);
                                  setRecipientName('');
                                  setRecipientPhone('');
                                  setError('');
                                }}
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </>
                      )}

                    {/* Fully claimed */}
                    {remaining === 0 && (
                      <p className="notice">
                        All food has been claimed.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer>
          FoodShare · Building a community with less food waste.
        </footer>
      </main>
    </div>
  );
}

export default App;
