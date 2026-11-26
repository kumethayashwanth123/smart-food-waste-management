
import { useEffect, useState } from 'react';
import './index.css';
import LocationPicker from './LocationPicker';

const API = 'http://localhost:8081/api/food';

const slides = [
  {
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1400',
    title: 'Good food deserves a second chance.',
    description: 'Share surplus food and help build a community with less food waste.',
  },
  {
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=1400',
    title: 'Share fresh food. Share happiness.',
    description: 'Connect surplus food with people who need it.',
  },
  {
    image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1400',
    title: 'Together, we can reduce food waste.',
    description: 'Every meal shared makes a meaningful difference.',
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

const emptyClaimForm = {
  recipientName: '',
  phoneNumber: '',
  quantity: 1,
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

  const [showClaimForm, setShowClaimForm] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [claimForm, setClaimForm] = useState(emptyClaimForm);
  const [claiming, setClaiming] = useState(false);

  const [markingFoodId, setMarkingFoodId] = useState(null);
  const [activeSlide, setActiveSlide] = useState(0);

  // Load food listings
  const loadFoods = async () => {
    try {
      const response = await fetch(API);

      if (!response.ok) {
        throw new Error(`Unable to load food listings. HTTP ${response.status}`);
      }

      const data = await response.json();
      setFoods(data);
      return true;
    } catch (err) {
      console.error('Loading foods error:', err);
      setError('Could not connect to Spring Boot. Please check the backend.');
      return false;
    }
  };

  useEffect(() => {
    loadFoods();

    const timer = setInterval(loadFoods, 30000);

    return () => clearInterval(timer);
  }, []);

  // Homepage slider
  useEffect(() => {
    const sliderTimer = setInterval(() => {
      setActiveSlide((previous) =>
        (previous + 1) % slides.length
      );
    }, 4000);

    return () => clearInterval(sliderTimer);
  }, []);

  const previousSlide = () => {
    setActiveSlide((previous) =>
      (previous - 1 + slides.length) % slides.length
    );
  };

  const nextSlide = () => {
    setActiveSlide((previous) =>
      (previous + 1) % slides.length
    );
  };

  // Food form changes
  const handleChange = (event) => {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  // Add food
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
        const errorText = await response.text();
        console.error('Add food API error:', errorText);
        throw new Error(`Unable to save food. HTTP ${response.status}: ${errorText}`);
      }

      setMessage('Food listing added successfully!');
      setForm({ ...emptyForm });
      setShowForm(false);

      await loadFoods();
    } catch (err) {
      console.error('Add food error:', err);
      setError(err.message || 'Could not add food. Check your Spring Boot API.');
    }
  };

  // Open claim form
  const openClaimForm = (food) => {
    setSelectedFood(food);
    setClaimForm({ ...emptyClaimForm });
    setShowClaimForm(true);
    setMessage('');
    setError('');
  };

  // Mark entire remaining food as claimed
  const handleMarkAsClaimed = async (food) => {
    if (
      !food ||
      food.status !== 'AVAILABLE' ||
      markingFoodId !== null
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to mark ${food.foodName} as claimed?`
    );

    if (!confirmed) return;

    setMarkingFoodId(food.id);
    setError('');
    setMessage('');

    try {
      const response = await fetch(`${API}/${food.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          status: 'CLAIMED',
        }),
      });

      const responseText = await response.text();

      console.log('Mark as claimed response:', {
        foodId: food.id,
        status: response.status,
        response: responseText,
      });

      if (!response.ok) {
        throw new Error(
          `HTTP ${response.status}: ${responseText || 'Unable to update food status'}`
        );
      }

      setMessage(`${food.foodName} successfully marked as claimed!`);

      // Refresh food listings and dashboard statistics
      const refreshed = await loadFoods();

      if (!refreshed) {
        setMessage('Food was updated, but the listing refresh failed. Please refresh the page.');
      }

    } catch (err) {
      console.error('Mark as claimed error:', err);
      setError(err.message || 'Could not update food status.');
    } finally {
      setMarkingFoodId(null);
    }
  };

  // Claim form changes
  const handleClaimChange = (event) => {
    setClaimForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  // Submit partial claim
  const handleClaimSubmit = async (event) => {
    event.preventDefault();

    if (!selectedFood || claiming) return;

    const quantity = Number(claimForm.quantity);

    const availableQuantity = Number(
      selectedFood.availableQuantity ?? selectedFood.quantity
    );

    if (!claimForm.recipientName.trim()) {
      setError('Please enter recipient name.');
      return;
    }

    if (!/^[0-9]{10}$/.test(claimForm.phoneNumber.trim())) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    if (
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      quantity > availableQuantity
    ) {
      setError(
        `Please enter a quantity between 1 and ${availableQuantity}.`
      );
      return;
    }

    setClaiming(true);
    setError('');
    setMessage('');

    try {
      const response = await fetch(`${API}/${selectedFood.id}/claim`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          recipientName: claimForm.recipientName.trim(),
          phoneNumber: claimForm.phoneNumber.trim(),
          quantity: quantity,
        }),
      });

      const responseText = await response.text();

      let result = {};

      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch {
        result = { message: responseText };
      }

      if (!response.ok) {
        console.error('Claim API Error:', {
          status: response.status,
          response: result,
          foodId: selectedFood.id,
        });

        throw new Error(
          result.message ||
          result.error ||
          `Claim failed. HTTP Status: ${response.status}`
        );
      }

      setMessage(
        result.quantityClaimed != null
          ? `Successfully claimed ${result.quantityClaimed} portions. Remaining quantity: ${result.remainingQuantity}.`
          : 'Food claimed successfully!'
      );

      setShowClaimForm(false);
      setSelectedFood(null);
      setClaimForm({ ...emptyClaimForm });

      await loadFoods();

    } catch (err) {
      console.error('Claim failed:', err);
      setError(err.message || 'Could not claim food.');
    } finally {
      setClaiming(false);
    }
  };

  // Hide expired food
  const activeFoods = foods.filter(
    (food) => !isExpired(food)
  );

  // Search
  const filteredFoods = activeFoods.filter((food) =>
    `${food.foodName || ''} ${food.location || ''} ${
      food.donorName || ''
    } ${food.donorType || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Dashboard statistics
  const available = activeFoods.filter(
    (food) => food.status === 'AVAILABLE'
  ).length;

  const claimed = activeFoods.filter(
    (food) => food.status === 'CLAIMED'
  ).length;

  // Minimum expiry date
  const minimumDateTime = new Date(
    Date.now() - new Date().getTimezoneOffset() * 60000
  )
    .toISOString()
    .slice(0, 16);

  return (
    <div className="app-shell">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">♻</div>
          <div>
            <strong>FoodShare</strong>
            <small>Waste less. Share more.</small>
          </div>
        </div>

        <p className="nav-heading">WORKSPACE</p>

        <div className="nav-item active">
          ▦ &nbsp; Dashboard
        </div>

        <div
          className="nav-item"
          onClick={() =>
            document.getElementById('food-listings')
              ?.scrollIntoView({ behavior: 'smooth' })
          }
        >
          ♧ &nbsp; Food listings
        </div>

        <div
          className="nav-item"
          onClick={() =>
            document.getElementById('community-impact')
              ?.scrollIntoView({ behavior: 'smooth' })
          }
        >
          ♡ &nbsp; Community impact
        </div>

        <div className="sidebar-note">
          <span>🌱</span>
          <strong>Small actions, big impact.</strong>
          <p>
            Every shared meal is a step towards less food waste.
          </p>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* TOP BAR */}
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

        {/* IMAGE SLIDER */}
        <section
          className="hero-slider"
          style={{
            backgroundImage: `
              linear-gradient(
                90deg,
                rgba(0,0,0,0.75),
                rgba(0,0,0,0.15)
              ),
              url("${slides[activeSlide].image}")
            `,
          }}
        >
          <div className="hero-content">
            <p className="banner-label">MAKE EVERY MEAL COUNT</p>

            <h2>{slides[activeSlide].title}</h2>
            <p>{slides[activeSlide].description}</p>

            <div className="hero-buttons">
              <button
                className="hero-donate-btn"
                onClick={() => {
                  setShowForm(true);
                  setMessage('');
                  setError('');

                  setTimeout(() => {
                    document.getElementById('donation-form')
                      ?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      });
                  }, 100);
                }}
              >
                Donate Food
              </button>

              <button
                className="hero-explore-btn"
                onClick={() =>
                  document.getElementById('food-listings')
                    ?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                Explore Food
              </button>
            </div>
          </div>

          {/* SLIDER CONTROLS */}
          <div className="slider-controls">
            <button onClick={previousSlide} aria-label="Previous image">
              ❮
            </button>

            {slides.map((slide, index) => (
              <button
                key={index}
                className={activeSlide === index ? 'active-dot' : ''}
                onClick={() => setActiveSlide(index)}
                aria-label={`Show image ${index + 1}`}
              />
            ))}

            <button onClick={nextSlide} aria-label="Next image">
              ❯
            </button>
          </div>
        </section>

        {/* DASHBOARD STATISTICS */}
        <section className="stats-grid" id="community-impact">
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

        {/* MESSAGES */}
        {message && <p className="notice">{message}</p>}
        {error && <p className="error-message">{error}</p>}

        {/* ADD FOOD FORM */}
        {showForm && (
          <section className="panel form-panel" id="donation-form">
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

              {/* MAP PICKER */}
              <div style={{ gridColumn: '1 / -1' }}>
                <h3>Select Pickup Point on Map</h3>
                <p>
                  Click the map or drag the marker to the exact pickup point.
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
                  min={minimumDateTime}
                  required
                />
              </label>

              <button className="primary-btn full-width" type="submit">
                Save Food Listing
              </button>
            </form>
          </section>
        )}

        {/* CLAIM FOOD FORM */}
        {showClaimForm && selectedFood && (
          <section className="panel form-panel">
            <div className="section-heading">
              <div>
                <h2>Claim Food</h2>
                <p>
                  {selectedFood.foodName} · {selectedFood.location}
                </p>
                <p>
                  Available portions:{' '}
                  <strong>
                    {selectedFood.availableQuantity ??
                      selectedFood.quantity}
                  </strong>
                </p>
              </div>

              <button
                className="close-btn"
                type="button"
                onClick={() => {
                  setShowClaimForm(false);
                  setSelectedFood(null);
                  setError('');
                }}
              >
                ✕
              </button>
            </div>

            <form className="food-form" onSubmit={handleClaimSubmit}>
              <label>
                Recipient Name
                <input
                  name="recipientName"
                  placeholder="Enter your name"
                  value={claimForm.recipientName}
                  onChange={handleClaimChange}
                  required
                />
              </label>

              <label>
                Phone Number
                <input
                  name="phoneNumber"
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={claimForm.phoneNumber}
                  onChange={handleClaimChange}
                  pattern="[0-9]{10}"
                  maxLength="10"
                  required
                />
              </label>

              <label>
                Number of Portions
                <input
                  name="quantity"
                  type="number"
                  min="1"
                  max={
                    selectedFood.availableQuantity ??
                    selectedFood.quantity
                  }
                  value={claimForm.quantity}
                  onChange={handleClaimChange}
                  required
                />
              </label>

              <button
                className="primary-btn full-width"
                type="submit"
                disabled={claiming}
              >
                {claiming ? 'Claiming...' : 'Confirm Claim'}
              </button>

              <button
                className="status-btn full-width"
                type="button"
                disabled={claiming}
                onClick={() => {
                  setShowClaimForm(false);
                  setSelectedFood(null);
                  setError('');
                }}
              >
                Cancel
              </button>
            </form>
          </section>
        )}

        {/* FOOD LISTINGS */}
        <section id="food-listings" className="panel listings-panel">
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

          {/* SEARCH */}
          <input
            className="search-input"
            placeholder="Search by food, donor or location..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {/* FOOD CARDS */}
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

                const remainingQuantity =
                  food.availableQuantity ?? food.quantity;

                const canClaim =
                  food.status === 'AVAILABLE' &&
                  remainingQuantity > 0;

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
                      <span>Quantity: {remainingQuantity}</span>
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

                    {canClaim && (
                      <>
                        <button
                          className="primary-btn full-width"
                          style={{ marginTop: '8px' }}
                          onClick={() => openClaimForm(food)}
                        >
                          Claim Food
                        </button>

                        <button
                          className="status-btn full-width"
                          style={{ marginTop: '8px' }}
                          onClick={() => handleMarkAsClaimed(food)}
                          disabled={markingFoodId === food.id}
                        >
                          {markingFoodId === food.id
                            ? 'Updating...'
                            : 'Mark as Claimed'}
                        </button>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer>
          FoodShare · Building a community with less food waste.
        </footer>
      </main>
    </div>
  );
}

export default App;
