'use strict';

const form = document.querySelector('.form');
const containerWorkouts = document.querySelector('.workouts');
const inputType = document.querySelector('.form__input--type');
const inputDistance = document.querySelector('.form__input--distance');
const inputDuration = document.querySelector('.form__input--duration');
const inputCadence = document.querySelector('.form__input--cadence');
const inputElevation = document.querySelector('.form__input--elevation');
const popup = document.querySelector('.confirm-popup');
const overlay = document.querySelector('.confirm-overlay');
const deleteBtn = popup.querySelector('.confirm-delete');
const cancelBtn = popup.querySelector('.confirm-cancel');
const deleteAllBtn = document.querySelector(
  '.workout__delete__all__button_button',
);
const sortBtn = document.querySelector('.sort__by__button__options');

class Workout {
  date = new Date();
  id = (Date.now() + '').slice(-10);
  clicks = 0;

  constructor(coords, distance, duration) {
    this.coords = coords; // [lat, lng]
    this.distance = distance; // in km
    this.duration = duration; // in min
  }

  _setDescription() {
    // prettier-ignore
    const months_in_the_year = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    this.description = `${this.type[0].toUpperCase() + this.type.slice(1)} on ${months_in_the_year[this.date.getMonth()]} ${this.date.getDate()}`;
  }

  calcPace() {
    // min/km
    this.pace = this.duration / this.distance;
    // return this.pace;
  }

  calcSpeed() {
    // km/h
    this.speed = this.distance / (this.duration / 60);
  }

  click() {
    this.clicks++;
  }
}
class Running extends Workout {
  type = 'running';
  constructor(coords, distance, duration, cadence, elevationGain) {
    super(coords, distance, duration);
    this.cadence = cadence;
    this.elevationGain = elevationGain = 0;
    this.calcPace();
    this.calcSpeed();
    this._setDescription();
  }
}
class Cycling extends Workout {
  type = 'cycling';

  constructor(coords, distance, duration, elevationGain, elevation, cadence) {
    super(coords, distance, duration);
    this.elevation = elevation;
    this.elevationGain = elevationGain;
    this.cadence = cadence;
    this.calcPace();
    this.calcSpeed();
    this._setDescription();
  }
}

// const run1 = new Running([39, -12], 5.2, 24, 178);
// const cycling1 = new Cycling([39, -12], 27, 95, 523);
// console.log(run1, cycling1);

///////////////////////////////////////////////////////
// APPLICATION ARCHITECTURE

class App {
  #map;
  #mapZoomLevel = 13;
  #mapEvent;
  #workouts = [];
  #originalworkouts;
  #editingWorkout;
  #editingWorkout_id;
  #currentMarker;
  #markerGroup = [];
  constructor() {
    // Get user's position
    this._getPosition();

    // Get data from local storage
    this._getLocalStorage();

    // Attach event handlers

    form.addEventListener('submit', this._newWorkout.bind(this));

    inputType.addEventListener('change', this._toggleElevationField);

    containerWorkouts.addEventListener('click', this._moveToPopup.bind(this));
    containerWorkouts.addEventListener('click', this._editWorkout.bind(this));
    containerWorkouts.addEventListener('click', this._openPopUp.bind(this));

    sortBtn.addEventListener('change', this._sortWorkouts.bind(this));

    popup.addEventListener('click', this._deleteWorkout.bind(this));
    deleteAllBtn.addEventListener('click', this._deleteAllWorkouts.bind(this));
  }

  _getPosition() {
    if (navigator.geolocation) {
    }
    navigator.geolocation.getCurrentPosition(
      this._loadMap.bind(this),
      function () {
        alert('Could not get your position');
      },
    );
  }

  _loadMap(position) {
    const { latitude } = position.coords;
    const { longitude } = position.coords;
    console.log(`https://www.google.com/maps/@${latitude},${longitude},`);
    const coords = [latitude, longitude];

    this.#map = L.map('map').setView(coords, this.#mapZoomLevel);
    // console.log(map);

    L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(this.#map);

    // Handling clicks on map
    this.#map.on('click', this._showForm.bind(this));

    this.#workouts.forEach(work => {
      this._renderWorkoutMarker(work);
    });
  }

  _showForm(mapE) {
    this.#mapEvent = mapE;
    form.classList.remove('hidden');
    inputDistance.focus();
  }

  _hideForm() {
    inputDistance.value =
      inputDuration.value =
      inputCadence.value =
      inputElevation.value =
        '';
    form.style.display = 'none';
    form.classList.add('hidden');
    setTimeout(() => (form.style.display = 'grid'), 1000);
  }

  _toggleElevationField() {
    inputElevation.closest('.form__row').classList.toggle('form__row--hidden');
    inputCadence.closest('.form__row').classList.toggle('form__row--hidden');
  }

  _sortWorkouts(e) {
    if (sortBtn.value === 'Any') {
      // console.log('Button works');
      window.location.reload(true);
    }

    if (sortBtn.value === 'Distance') {
      const sortedArray = this.#workouts.toSorted(
        (a, b) => b.distance - a.distance,
      );
      console.log(this.#workouts);

      sortedArray.forEach(workout => {
        const el = document.querySelector(`[data-id="${workout.id}"]`);
        containerWorkouts.appendChild(el);
      });
    }
    if (sortBtn.value === 'Duration') {
      // console.log('Button works');
      const sortedArray = this.#workouts.toSorted(
        (a, b) => b.duration - a.duration,
      );
      sortedArray.forEach(workout => {
        const el = document.querySelector(`[data-id="${workout.id}"]`);
        containerWorkouts.appendChild(el);
      });
    }
    if (sortBtn.value === 'Speed') {
      // console.log('Button works');
      const sortedArray = this.#workouts.toSorted((a, b) => b.speed - a.speed);
      sortedArray.forEach(workout => {
        const el = document.querySelector(`[data-id="${workout.id}"]`);
        containerWorkouts.appendChild(el);
      });
    }

    if (sortBtn.value === 'Cadence') {
      // console.log('Button works');
      const sortedArray = this.#workouts.toSorted((a, b) => {
        if (a.type === 'running' && b.type !== 'running') return -1;
        if (a.type !== 'running' && b.type === 'running') return 1;
        if (a.type === 'running' && b.type === 'running') {
          return b.cadence - a.cadence;
        }
      });
      // console.log(sortedArray);
      sortedArray.forEach(workout => {
        const el = document.querySelector(`[data-id="${workout.id}"]`);
        containerWorkouts.appendChild(el);
      });
    }
    if (sortBtn.value === 'Elevation') {
      // console.log('Button works');
      const sortedArray = this.#workouts.toSorted((a, b) => {
        if (a.type === 'cycling' && b.type !== 'cycling') return -1;
        if (a.type !== 'cycling' && b.type === 'cycling') return 1;
        if (a.type === 'cycling' && b.type === 'cycling') {
          return b.elevationGain - a.elevationGain;
        }
      });
      // console.log(sortedArray);
      sortedArray.forEach(workout => {
        const el = document.querySelector(`[data-id="${workout.id}"]`);
        containerWorkouts.appendChild(el);
      });
    }
  }

  _newWorkout(e) {
    const months = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];
    if (this.#editingWorkout_id) {
      e.preventDefault();
      const updatedType = inputType.value;
      const updatedDistance = +inputDistance.value;
      const updatedDuration = +inputDuration.value;
      const updatedElevation = +inputElevation.value;
      const updatedCadence = +inputCadence.value;

      console.log(this.#editingWorkout.coords);

      this.#editingWorkout.type = updatedType;
      this.#editingWorkout.distance = updatedDistance;
      this.#editingWorkout.duration = updatedDuration;

      this.#editingWorkout.cadence = updatedCadence;
      // if (updatedType === 'cycling')
      this.#editingWorkout.elevation = updatedElevation;

      this.#editingWorkout.description = `${this.#editingWorkout.type[0].toUpperCase() + this.#editingWorkout.type.slice(1)}

       on ${months[new Date().getMonth()]} ${new Date().getDate()}`;

      this._reRenderWorkoutMarker(this.#editingWorkout);
      this._renderWorkout(this.#editingWorkout);

      this._setLocalStorage();
      // this._getLocalStorage();

      this._hideForm();

      console.log(this.#editingWorkout);
    }

    if (!this.#editingWorkout_id) {
      const validInputs = (...inputs) =>
        inputs.every(inp => Number.isFinite(inp));

      const allPositive = (...inputs) => inputs.every(inp => inp > 0);

      e.preventDefault();
      // Get data from form
      const type = inputType.value;
      const distance = +inputDistance.value;
      const duration = +inputDuration.value;
      const { lat, lng } = this.#mapEvent.latlng;
      const cadence = +inputCadence.value;
      const elevation = +inputElevation.value;
      let workout;

      // If workout running, create running object
      if (type === 'running') {
        // Check if data is valid
        if (
          // !Number.isFinite(distance) ||
          // !Number.isFinite(duration) ||
          // !Number.isFinite(cadence)
          !validInputs(distance, duration, cadence) ||
          !allPositive(distance, duration, cadence)
        )
          return alert('Inputs have to be positive numbers');

        workout = new Running(
          [lat, lng],
          distance,
          duration,
          cadence,
          elevation,
        );
      }

      if (type === 'cycling') {
        // If workout cycling, create cycling object

        if (
          !validInputs(distance, duration, elevation) ||
          !allPositive(distance, duration)
        )
          return alert('Inputs have to be positive numbers');

        workout = new Cycling(
          [lat, lng],
          distance,
          duration,
          elevation,
          cadence,
        );
      }

      // Add new object to workout array
      this.#workouts.push(workout);
      // this.#originalworkouts.push(workout);
      console.log(this.#workouts);

      // Render workout on map as marker
      this._renderWorkoutMarker(workout);

      // Render workout on list
      this._renderWorkout(workout);

      // Hide form + Clear input fields
      this._hideForm();

      // Set local storage to all workouts
      this._setLocalStorage();
    }
    this.#editingWorkout_id = null;
  }
  _renderWorkoutMarker(workout) {
    this.#currentMarker = L.marker(workout.coords)
      .addTo(this.#map)
      .bindPopup(
        L.popup({
          maxWidth: 250,
          minWidth: 100,
          autoClose: false,
          closeOnClick: false,
          className: `${workout.type}-popup`,
        }),
      )
      .setPopupContent(
        `${workout.type === 'running' ? '🏃‍♂️' : '🚴‍♀️'}${workout.description}`,
      )
      .openPopup();

    this.#markerGroup.push(this.#currentMarker);
    workout.markerID = this.#currentMarker._leaflet_id;
    // console.log(this.#markerGroup);
    // console.log(this.#currentMarker);
  }
  _reRenderWorkoutMarker(workout) {
    const marker = this.#markerGroup.find(
      m => m._leaflet_id === workout.markerID,
    );

    this.#map.removeLayer(marker);
    this._renderWorkoutMarker(workout);
  }
  _renderWorkout(workout) {
    let html = `
        <li class="workout workout--${workout.type}" data-id="${workout.id}">
          <h2 class="workout__title">${workout.description}</h2>
          <div class="workout__details">
            <span class="workout__icon">${workout.type === 'running' ? '🏃‍♂️' : '🚴‍♀️'}</span>
            <span class="workout__value">${workout.distance}</span>
            <span class="workout__unit">km</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">⏱</span>
            <span class="workout__value">${workout.duration}</span>
            <span class="workout__unit">min</span>
          </div>
          `;

    if (workout.type === 'running')
      html += `
           <div class="workout__details">
            <span class="workout__icon">⚡️</span>
            <span class="workout__value">${workout.pace.toFixed(1)}</span>
            <span class="workout__unit">min/km</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">🦶🏼</span>
            <span class="workout__value">${workout.cadence}</span>
            <span class="workout__unit">spm</span>
            &nbsp
            <button class="workout__edit__button" type="button">Edit</button>
            <button class="workout__delete__button" type="button">Delete</button>
          </div>
        </li>
        `;

    if (workout.type === 'cycling')
      html += `
      <div class="workout__details">
            <span class="workout__icon">⚡️</span>
            <span class="workout__value">${workout.speed.toFixed(1)}</span>
            <span class="workout__unit">km/h</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">⛰</span>
            <span class="workout__value">${workout.elevationGain === 0 ? workout.elevation : workout.elevationGain}</span>
            <span class="workout__unit">m</span>
            &nbsp
            <button class="workout__edit__button" type="button">Edit</button>
            <button class="workout__delete__button" type="button">Delete</button>
          </div>
          `;

    // If replacing an existing workout (editing)
    const existing = document.querySelector(
      `.workout[data-id="${workout.id}"]`,
    );

    if (this.#editingWorkout_id) {
      existing.outerHTML = html;
      return;
    }

    // Otherwise insert like usual
    form.insertAdjacentHTML('afterend', html);
  }

  _moveToPopup(e) {
    if (
      !e.target.classList.contains('workout__edit__button') &&
      !e.target.classList.contains('workout__delete__button')
    ) {
      const workoutEl = e.target.closest('.workout');
      // console.log(e);
      // console.log(workoutEl);

      if (!workoutEl) return;

      const workout = this.#workouts.find(
        work => work.id === workoutEl.dataset.id,
      );
      // console.log(workout);

      this.#map.setView(workout.coords, this.#mapZoomLevel, {
        animate: true,
        pan: {
          duration: 1,
        },
      });

      /// using the public interface
      // workout.click();
    }
  }
  _setLocalStorage() {
    localStorage.setItem('workouts', JSON.stringify(this.#workouts));
  }

  _getLocalStorage() {
    const data = JSON.parse(localStorage.getItem('workouts'));
    if (!data) return;

    this.#workouts = data.map(obj => {
      if (obj.type === 'running')
        return Object.assign(new Running([], 0, 0, 0), obj);
      if (obj.type === 'cycling')
        return Object.assign(new Cycling([], 0, 0, 0), obj);
    });

    this.#workouts.forEach(work => this._renderWorkout(work));
  }

  reset() {
    localStorage.removeItem('workouts');
    location.reload();
  }
  _editWorkout(e) {
    if (e.target.classList.contains('workout__edit__button')) {
      const workoutEl = e.target.closest('.workout');
      const workout = this.#workouts.find(
        work => work.id === workoutEl.dataset.id,
      );

      inputType.value = workout.type;
      inputDistance.value = workout.distance;
      inputDuration.value = workout.duration;
      if (workout.type === 'running') inputCadence.value = workout.cadence;
      if (workout.type === 'cycling')
        inputElevation.value = workout.elevationGain;

      this._showForm();

      this.#editingWorkout = workout;
      this.#editingWorkout_id = workout.id;
    }
  }
  _openPopUp(e) {
    if (e.target.classList.contains('workout__delete__button')) {
      const workoutEl = e.target.closest('.workout');
      const workout = this.#workouts.find(
        work => work.id === workoutEl.dataset.id,
      );

      this.#editingWorkout = workout;
      this.#editingWorkout_id = workout.id;

      popup.classList.remove('hidden');
      overlay.classList.remove('hidden');
    }
  }

  _deleteWorkout(e) {
    if (e.target.classList.contains('workout__delete__button')) {
      const workoutEl = e.target.closest('.workout');
      const workout = this.#workouts.find(
        work => work.id === workoutEl.dataset.id,
      );
      this.#editingWorkout = workout;
    }
    if (e.target.classList.contains('confirm-delete')) {
      this.#workouts.splice(this.#workouts.indexOf(this.#editingWorkout), 1);
      this.#markerGroup.forEach(m => {
        if (this.#editingWorkout.markerID === m._leaflet_id)
          this.#map.removeLayer(m);
      });
      // this.#map.removeLayer(this.#currentMarker);
      this._setLocalStorage();

      const el = document.querySelector(
        `.workout[data-id="${this.#editingWorkout.id}"]`,
      );

      el.remove();
      this.#editingWorkout_id = null;

      popup.classList.add('hidden');
      overlay.classList.add('hidden');
    }
    if (e.target.classList.contains('confirm-cancel')) {
      popup.classList.add('hidden');
      overlay.classList.add('hidden');
    }
  }
  _deleteAllWorkouts(e) {
    e.stopPropagation();
    this.#workouts.splice(0, this.#workouts.length);
    this.#markerGroup.forEach(m => this.#map.removeLayer(m));
    document.querySelectorAll('.workout').forEach(el => el.remove());

    this._setLocalStorage();
  }
}

const app = new App();
