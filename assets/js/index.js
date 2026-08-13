// 1. API Settings 

const nasaKey = "bU7WaOFtMVnWeJGvbySkFHQt5WestD49c69xOgQa";
const apodUrl = "https://api.nasa.gov/planetary/apod";
const launchesUrl = "https://lldev.thespacedevs.com/2.3.0/launches/upcoming/";
const planetsUrl = "https://solar-system-opendata-proxy.vercel.app/api/planets";

// 2. Store Data
let planetsList = [];
let launchesList = [];

//  3. Navigation Between Sections 
function startNavigation() {
    const navLinks = document.querySelectorAll(".nav-link");
    const sections = document.querySelectorAll(".app-section");

    function showSection(sectionName) {
        sections.forEach(section => {
            section.classList.add("hidden");
        });

        const targetSection = document.querySelector(`.app-section[data-section="${sectionName}"]`);
        if (targetSection) {
            targetSection.classList.remove("hidden");
        }

        navLinks.forEach(link => {
            if (link.dataset.section === sectionName) {
                link.classList.remove("text-slate-300", "hover:bg-slate-800");
                link.classList.add("bg-blue-500/10", "text-blue-400");
            } else {
                link.classList.remove("bg-blue-500/10", "text-blue-400");
                link.classList.add("text-slate-300", "hover:bg-slate-800");
            }
        });

        window.scrollTo(0, 0);
    }

    navLinks.forEach(link => {
        link.addEventListener("click", function (e) {
            e.preventDefault();
            const sectionName = this.dataset.section;
            showSection(sectionName);
            closeSidebar(); 
        });
    });

    showSection("today-in-space");
}

// 4. Mobile Sidebar 
function startSidebar() {
    const sidebar = document.getElementById("sidebar");
    const toggleBtn = document.getElementById("sidebar-toggle");
    let overlay = null;

    function openSidebar() {
        sidebar.classList.add("sidebar-open");
        if (!overlay) {
            overlay = document.createElement("div");
            overlay.className = "sidebar-overlay";
            overlay.addEventListener("click", closeSidebar);
            document.body.appendChild(overlay);
        }
    }

    function closeSidebar() {
        sidebar.classList.remove("sidebar-open");
        if (overlay) {
            overlay.remove();
            overlay = null;
        }
    }

    if (toggleBtn && sidebar) {
        toggleBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (sidebar.classList.contains("sidebar-open")) {
                closeSidebar();
            } else {
                openSidebar();
            }
        });
    }

    window.closeSidebar = closeSidebar;
}

//  5. Get NASA Picture of the Day 
async function getPictureOfTheDay(date = null) {
    const imageContainer = document.getElementById("apod-image-container");
    const loadingElement = document.getElementById("apod-loading");
    const imageElement = document.getElementById("apod-image");

    if (!imageContainer || !loadingElement || !imageElement) return;

    try {
        loadingElement.classList.remove("hidden");
        imageElement.classList.add("hidden");
        imageElement.src = "";

        const oldOverlay = imageContainer.querySelector(".absolute.inset-0:not(#apod-loading)");
        if (oldOverlay) {
            oldOverlay.remove();
        }

        let url = `${apodUrl}?api_key=${nasaKey}`;
        if (date) {
            url += `&date=${date}`;
        }

        const response = await fetch(url);
        if (!response.ok) throw new Error("Failed to fetch data");
        const data = await response.json();

        const localDate = new Date(data.date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });

        document.getElementById("apod-date").textContent = `Astronomy Picture of the Day - ${localDate}`;
        document.getElementById("apod-date-detail").innerHTML = `<i class="far fa-calendar mr-2"></i>${localDate}`;
        document.getElementById("apod-date-info").textContent = localDate;
        document.getElementById("apod-title").textContent = data.title;
        document.getElementById("apod-explanation").textContent = data.explanation;

        const copyrightElement = document.getElementById("apod-copyright");
        if (data.copyright) {
            copyrightElement.innerHTML = `<i class="fas fa-copyright mr-1"></i>Copyright: ${data.copyright.trim()}`;
            copyrightElement.classList.remove("hidden");
        } else {
            copyrightElement.classList.add("hidden");
        }

        document.getElementById("apod-media-type").textContent = data.media_type === "image" ? "Image" : "Video";

        if (data.media_type === "image") {
            imageElement.src = data.url;
            imageElement.alt = data.title;
            imageElement.onload = () => {
                loadingElement.classList.add("hidden");
                imageElement.classList.remove("hidden");
            };
            imageElement.onerror = () => {
                loadingElement.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-4xl text-red-400 mb-4"></i>
                    <p class="text-slate-400">Failed to load image</p>
                `;
            };

         
            const overlay = document.createElement("div");
            overlay.className = "absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity";
            overlay.innerHTML = `
                <div class="absolute bottom-6 left-6 right-6">
                    <a href="${data.hdurl || data.url}" target="_blank" class="block w-full py-3 bg-white/10 backdrop-blur-md rounded-lg font-semibold hover:bg-white/20 transition-colors text-center">
                        <i class="fas fa-expand mr-2"></i>View Full Resolution
                    </a>
                </div>
            `;
            imageContainer.appendChild(overlay);
        } else if (data.media_type === "video") {
            loadingElement.classList.add("hidden");
            imageContainer.innerHTML = `
                <iframe 
                    src="${data.url}" 
                    class="w-full h-full" 
                    frameborder="0" 
                    allowfullscreen
                ></iframe>
            `;
        }
    } catch (error) {
        console.error("Error fetching picture:", error);
        loadingElement.innerHTML = `
            <i class="fas fa-exclamation-triangle text-4xl text-red-400 mb-4"></i>
            <p class="text-slate-400">Failed to load today's image</p>
            <p class="text-slate-500 text-sm mt-2">Please try again later</p>
        `;
    }
}

// 6. Date Picker for Picture of the Day
function startDatePicker() {
    const dateInput = document.getElementById("apod-date-input");
    if (!dateInput) return;

    const wrapper = dateInput.closest(".date-input-wrapper");
    const loadBtn = document.getElementById("load-date-btn");
    const todayBtn = document.getElementById("today-apod-btn");

    if (!wrapper || !loadBtn || !todayBtn) return;

  
    function formatDate(d) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    const todayStr = formatDate(new Date());
    dateInput.max = todayStr;
    dateInput.value = todayStr;


    function updateLabel(dateValue) {
        if (dateValue) {
            const formattedDate = new Date(dateValue + "T00:00:00").toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric"
            });
            wrapper.setAttribute("data-date", formattedDate);
        } else {
            wrapper.setAttribute("data-date", "Select a date");
        }
    }

    updateLabel(todayStr);

    dateInput.addEventListener("change", () => {
        updateLabel(dateInput.value);
    });

    loadBtn.addEventListener("click", () => {
        if (dateInput.value) {
            getPictureOfTheDay(dateInput.value);
        }
    });

    todayBtn.addEventListener("click", () => {
        dateInput.value = todayStr;
        updateLabel(todayStr);
        getPictureOfTheDay(null);
    });

    dateInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter" && dateInput.value) {
            getPictureOfTheDay(dateInput.value);
        }
    });
}

// 7. Get Planets Data
async function getPlanetsData() {
    try {
        const response = await fetch(planetsUrl);
        if (!response.ok) throw new Error("Failed to fetch planets");
        const rawData = await response.json();

        planetsList = rawData.bodies.filter(body => body.isPlanet === true);

        planetsList.sort((a, b) => a.semimajorAxis - b.semimajorAxis);

        showPlanetsGrid();
        showPlanetTable();

        const earth = planetsList.find(p => p.englishName.toLowerCase() === "earth");
        if (earth) {
            showPlanetDetails(earth);
        } else if (planetsList.length > 0) {
            showPlanetDetails(planetsList[0]);
        }
    } catch (error) {
        console.error("Error fetching planets:", error);
        const grid = document.getElementById("planets-grid");
        if (grid) {
            grid.innerHTML = `
                <div class="col-span-full text-center py-8">
                    <i class="fas fa-exclamation-triangle text-red-400 text-4xl mb-4"></i>
                    <p class="text-slate-400">Failed to load planets. Please try again later.</p>
                </div>
            `;
        }
    }
}

// 8. Show Planets in Grid
function showPlanetsGrid() {
    const grid = document.getElementById("planets-grid");
    if (!grid) return;

    const colors = {
        mercury: "#eab308",
        venus: "#f97316",
        earth: "#3b82f6",
        mars: "#ef4444",
        jupiter: "#fb923c",
        saturn: "#facc15",
        uranus: "#06b6d4",
        neptune: "#2563eb"
    };

    const images = {
        mercury: "./assets/images/mercury.png",
        venus: "./assets/images/venus.png",
        earth: "./assets/images/earth.png",
        mars: "./assets/images/mars.png",
        jupiter: "./assets/images/jupiter.png",
        saturn: "./assets/images/saturn.png",
        uranus: "./assets/images/uranus.png",
        neptune: "./assets/images/neptune.png"
    };

    grid.innerHTML = planetsList.map(planet => {
        const key = planet.englishName.toLowerCase();
        const borderColor = colors[key] || "#64748b";
        const imgSrc = images[key] || "";
        const distanceAU = (planet.semimajorAxis / 149597870.7).toFixed(2);

        return `
            <div class="planet-card bg-slate-800/50 border border-slate-700 rounded-2xl p-4 transition-all cursor-pointer group" 
                data-planet-id="${planet.id}" 
                style="--planet-color: ${borderColor}" 
                onmouseover="this.style.borderColor='${borderColor}80'" 
                onmouseout="this.style.borderColor='#334155'">
                <div class="relative mb-3 h-24 flex items-center justify-center">
                    <img class="w-20 h-20 object-contain group-hover:scale-110 transition-transform" 
                        src="${imgSrc}" 
                        alt="${planet.englishName}" />
                </div>
                <h4 class="font-semibold text-center text-sm">${planet.englishName}</h4>
                <p class="text-xs text-slate-400 text-center">${distanceAU} AU</p>
            </div>
        `;
    }).join("");

    
    document.querySelectorAll(".planet-card").forEach(card => {
        card.addEventListener("click", function () {
            const planetId = this.dataset.planetId;
            const selectedPlanet = planetsList.find(p => p.id === planetId);
            if (selectedPlanet) {
                showPlanetDetails(selectedPlanet);
            }
        });
    });
}

//  9. Show Planet Comparison Table 
function showPlanetTable() {
    const tbody = document.getElementById("planet-comparison-tbody");
    if (!tbody) return;

    const bgColors = {
        mercury: "#6b7280",
        venus: "#fb923c",
        earth: "#3b82f6",
        mars: "#ef4444",
        jupiter: "#fdba74",
        saturn: "#fde047",
        uranus: "#22d3ee",
        neptune: "#2563eb"
    };

    // .....

    const earthBody = planetsList.find(p => p.englishName.toLowerCase() === "earth");
    const earthMassValue = earthBody && earthBody.mass ? earthBody.mass.massValue * Math.pow(10, earthBody.mass.massExponent) : 1;

    tbody.innerHTML = planetsList.map(planet => {
        const key = planet.englishName.toLowerCase();
        const dotColor = bgColors[key] || "#64748b";
        const distanceAU = (planet.semimajorAxis / 149597870.7).toFixed(2);
        const diameter = (planet.meanRadius * 2).toFixed(0);

        const planetMassValue = planet.mass ? planet.mass.massValue * Math.pow(10, planet.mass.massExponent) : 0;

        const relativeMass = earthMassValue ? (planetMassValue / earthMassValue).toFixed(3) : "N/A";

        let orbitalPeriod = planet.sideralOrbit.toFixed(0);
        if (planet.sideralOrbit > 365) {
            orbitalPeriod = `${(planet.sideralOrbit / 365.25).toFixed(1)} years`;
        } else {
            orbitalPeriod = `${orbitalPeriod} days`;
        }

        const moonsCount = planet.moons ? planet.moons.length : 0;

        let typeName = "Terrestrial";
        let bgStyleColor = "#f9731680";
        let textStyleColor = "#fb923c";

        if (["jupiter", "saturn"].includes(key)) {
            typeName = "Gas Giant";
            bgStyleColor = "#a855f780";
            textStyleColor = "#c084fc";
        } else if (["uranus", "neptune"].includes(key)) {
            typeName = "Ice Giant";
            bgStyleColor = "#3b82f680";
            textStyleColor = "#60a5fa";
        }

        const isEarthRow = key === "earth";
        const rowClass = isEarthRow
            ? "hover:bg-slate-800/30 transition-colors bg-blue-500/5"
            : "hover:bg-slate-800/30 transition-colors";

        return `
            <tr class="${rowClass}">
                <td class="px-4 md:px-6 py-3 md:py-4 sticky left-0 bg-slate-800 z-10">
                    <div class="flex items-center space-x-2 md:space-x-3">
                        <div class="w-6 h-6 md:w-8 md:h-8 rounded-full flex-shrink-0" style="background-color: ${dotColor}"></div>
                        <span class="font-semibold text-sm md:text-base whitespace-nowrap">${planet.englishName}</span>
                    </div>
                </td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${distanceAU}</td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${parseInt(diameter).toLocaleString()}</td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${relativeMass}</td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${orbitalPeriod}</td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${moonsCount}</td>
                <td class="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                    <span class="px-2 py-1 rounded text-xs" style="background-color: ${bgStyleColor}; color: ${textStyleColor}">
                        ${typeName}
                    </span>
                </td>
            </tr>
        `;
    }).join("");
}

// 10. Show Planet Details
function showPlanetDetails(planet) {
    const key = planet.englishName.toLowerCase();
    const images = {
        mercury: "./assets/images/mercury.png",
        venus: "./assets/images/venus.png",
        earth: "./assets/images/earth.png",
        mars: "./assets/images/mars.png",
        jupiter: "./assets/images/jupiter.png",
        saturn: "./assets/images/saturn.png",
        uranus: "./assets/images/uranus.png",
        neptune: "./assets/images/neptune.png"
    };

    const descriptions = {
        mercury: "Mercury is the smallest planet in the Solar System and the closest to the Sun. Its orbit around the Sun takes 87.97 Earth days, the shortest of all the planets in the Solar System.",
        venus: "Venus is the second planet from the Sun. It is named after the Roman goddess of love and beauty. As the second-brightest natural object in the night sky after the Moon, Venus can cast shadows.",
        earth: "Earth is the third planet from the Sun and the only astronomical object known to harbor life. About 29% of Earth's surface is land consisting of continents and islands. The remaining 71% is covered with water.",
        mars: "Mars is the fourth planet from the Sun and the second-smallest planet in the Solar System. Named after the Roman god of war, it is often referred to as the 'Red Planet' due to its reddish appearance.",
        jupiter: "Jupiter is the fifth planet from the Sun and the largest in the Solar System. It is a gas giant with a mass one-thousandth that of the Sun, but two-and-a-half times that of all the other planets combined.",
        saturn: "Saturn is the sixth planet from the Sun and the second-largest in the Solar System. It is a gas giant with an average radius about nine times that of Earth, and is best known for its extensive ring system.",
        uranus: "Uranus is the seventh planet from the Sun. It has the third-largest planetary radius and fourth-largest planetary mass in the Solar System. Uranus is unique in that it rotates on its side.",
        neptune: "Neptune is the eighth and farthest known planet from the Sun in the Solar System. It is the fourth-largest planet by diameter and the third-most-massive planet."
    };

    const imgElement = document.getElementById("planet-detail-image");
    if (imgElement) {
        imgElement.src = images[key] || "";
        imgElement.alt = planet.englishName;
    }

    const nameElement = document.getElementById("planet-detail-name");
    if (nameElement) {
        nameElement.textContent = planet.englishName;
    }

    const descElement = document.getElementById("planet-detail-description");
    if (descElement) {
        descElement.textContent = descriptions[key] || `${planet.englishName} is a fascinating celestial body in our Solar System with unique characteristics.`;
    }

    const distanceMillionKm = (planet.semimajorAxis / 1000000).toFixed(1);
    const radiusKm = planet.meanRadius ? planet.meanRadius.toFixed(0) : "N/A";
    const massStr = planet.mass ? `${planet.mass.massValue} × 10^${planet.mass.massExponent}` : "N/A";
    const densityVal = planet.density ? planet.density.toFixed(2) : "N/A";
    const orbitPeriodDays = planet.sideralOrbit ? planet.sideralOrbit.toFixed(2) : "N/A";
    const rotationHours = planet.sideralRotation ? planet.sideralRotation.toFixed(2) : "N/A";
    const moonsCount = planet.moons ? planet.moons.length : 0;
    const gravityVal = planet.gravity ? planet.gravity.toFixed(2) : "N/A";

    function setText(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    }

    setText("planet-distance", `${distanceMillionKm}M km`);
    setText("planet-radius", radiusKm === "N/A" ? "N/A" : `${parseInt(radiusKm).toLocaleString()} km`);
    setText("planet-mass", massStr === "N/A" ? "N/A" : `${massStr} kg`);
    setText("planet-density", densityVal === "N/A" ? "N/A" : `${densityVal} g/cm³`);
    setText("planet-orbital-period", orbitPeriodDays === "N/A" ? "N/A" : `${parseInt(orbitPeriodDays).toLocaleString()} days`);
    setText("planet-rotation", rotationHours === "N/A" ? "N/A" : `${rotationHours} hours`);
    setText("planet-moons", moonsCount);
    setText("planet-gravity", gravityVal === "N/A" ? "N/A" : `${gravityVal} m/s²`);

    setText("planet-discoverer", planet.discoveredBy || "Known since antiquity");
    setText("planet-discovery-date", planet.discoveryDate || "Ancient times");
    setText("planet-body-type", planet.bodyType || "Planet");

    const volumeStr = planet.vol ? `${planet.vol.volValue} × 10^${planet.vol.volExponent} km³` : "N/A";
    setText("planet-volume", volumeStr);

    const perihelionStr = planet.perihelion ? `${(planet.perihelion / 1000000).toFixed(1)}M km` : "N/A";
    const aphelionStr = planet.aphelion ? `${(planet.aphelion / 1000000).toFixed(1)}M km` : "N/A";
    const eccentricityStr = planet.eccentricity ? planet.eccentricity.toFixed(5) : "N/A";
    const inclinationStr = planet.inclination ? `${planet.inclination.toFixed(2)}°` : "N/A";
    const tiltStr = planet.axialTilt ? `${planet.axialTilt.toFixed(2)}°` : "N/A";
    const tempStr = planet.avgTemp ? `${planet.avgTemp - 273}°C` : "N/A";
    const escapeStr = planet.escape ? `${(planet.escape / 1000).toFixed(2)} km/s` : "N/A";

    setText("planet-perihelion", perihelionStr);
    setText("planet-aphelion", aphelionStr);
    setText("planet-eccentricity", eccentricityStr);
    setText("planet-inclination", inclinationStr);
    setText("planet-axial-tilt", tiltStr);
    setText("planet-temp", tempStr);
    setText("planet-escape", escapeStr);

   
    const factsList = document.getElementById("planet-facts");
    if (factsList) {
        const facts = [];
        if (planet.mass) facts.push(`Mass: ${planet.mass.massValue} × 10^${planet.mass.massExponent} kg`);
        if (planet.gravity) facts.push(`Surface gravity: ${planet.gravity} m/s²`);
        if (planet.density) facts.push(`Density: ${planet.density} g/cm³`);
        if (planet.axialTilt) facts.push(`Axial tilt: ${planet.axialTilt}°`);
        if (planet.discoveredBy) facts.push(`Discovered by: ${planet.discoveredBy}`);

        if (facts.length < 3) {
            facts.push(`Mean radius: ${planet.meanRadius.toFixed(0)} km`);
            if (planet.moons) facts.push(`Has ${planet.moons.length} moons`);
        }

        factsList.innerHTML = facts.slice(0, 4).map(fact => `
            <li class="flex items-start">
                <i class="fas fa-check text-green-400 mt-1 mr-2"></i>
                <span class="text-slate-300">${fact}</span>
            </li>
        `).join("");
    }
}

//  11. Get Launches Data
async function getLaunchesData() {
    try {
        const response = await fetch(`${launchesUrl}?limit=10`);
        if (!response.ok) throw new Error("Failed to fetch launches");
        const data = await response.json();

        launchesList = data.results;

        const counterFull = document.getElementById("launches-count");
        const counterMobile = document.getElementById("launches-count-mobile");
        if (counterFull) counterFull.textContent = `${launchesList.length} Launches`;
        if (counterMobile) counterMobile.textContent = `${launchesList.length}`;

        showFeaturedLaunch();
        showLaunchesGrid();
    } catch (error) {
        console.error("Error fetching launches:", error);
        const featured = document.getElementById("featured-launch");
        const grid = document.getElementById("launches-grid");

        const errorHTML = `
            <div class="col-span-full text-center py-12">
                <i class="fas fa-exclamation-triangle text-red-400 text-5xl mb-4"></i>
                <p class="text-slate-400 text-lg">Failed to load launches</p>
                <p class="text-slate-500 text-sm mt-2">Please try again later</p>
            </div>
        `;

        if (featured) featured.innerHTML = errorHTML;
        if (grid) grid.innerHTML = errorHTML;
    }
}

// 12. Show Featured Launch
function showFeaturedLaunch() {
    const container = document.getElementById("featured-launch");
    if (!container || launchesList.length === 0) return;

    const launch = launchesList[0];
    const launchDate = new Date(launch.net);
    const timeDiff = launchDate - new Date();
    const daysUntil = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

    const formattedDate = launchDate.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });

    const formattedTime = launchDate.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC"
    }) + " UTC";

    const statusAbbr = launch.status?.abbrev || "TBD";
    const statusColors = {
        Go: "green",
        Success: "green",
        TBD: "yellow",
        Hold: "red",
        TBC: "yellow"
    };
    const colorKey = statusColors[statusAbbr] || "blue";

    const imgUrl = launch.image?.image_url || launch.rocket?.configuration?.image_url || "";

    container.innerHTML = `
        <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
            <div class="absolute inset-0 bg-linear-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
                <div class="flex flex-col justify-between">
                    <div>
                        <div class="flex items-center gap-3 mb-4">
                            <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2">
                                <i class="fas fa-star"></i>
                                Featured Launch
                            </span>
                            <span class="px-4 py-1.5 bg-${colorKey}-500/20 text-${colorKey}-400 rounded-full text-sm font-semibold">
                                ${statusAbbr}
                            </span>
                        </div>
                        
                        <h3 class="text-3xl font-bold mb-3 leading-tight">${launch.name}</h3>
                        
                        <div class="flex flex-col xl:flex-row xl:items-center gap-4 mb-6 text-slate-400">
                            <div class="flex items-center gap-2">
                                <i class="fas fa-building"></i>
                                <span>${launch.launch_service_provider?.name || "Unknown Provider"}</span>
                            </div>
                            <div class="flex items-center gap-2">
                                <i class="fas fa-rocket"></i>
                                <span>${launch.rocket?.configuration?.name || "N/A"}</span>
                            </div>
                        </div>
                        
                        ${daysUntil > 0 ? `
                        <div class="inline-flex items-center gap-3 px-6 py-3 bg-linear-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
                            <i class="fas fa-clock text-2xl text-blue-400"></i>
                            <div>
                                <p class="text-2xl font-bold text-blue-400">${daysUntil}</p>
                                <p class="text-xs text-slate-400">Days Until Launch</p>
                            </div>
                        </div>
                        ` : ""}
                        
                        <div class="grid xl:grid-cols-2 gap-4 mb-6">
                            <div class="bg-slate-900/50 rounded-xl p-4">
                                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                                    <i class="fas fa-calendar"></i>
                                    Launch Date
                                </p>
                                <p class="font-semibold">${formattedDate}</p>
                            </div>
                            <div class="bg-slate-900/50 rounded-xl p-4">
                                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                                    <i class="fas fa-clock"></i>
                                    Launch Time
                                </p>
                                <p class="font-semibold">${formattedTime}</p>
                            </div>
                            <div class="bg-slate-900/50 rounded-xl p-4">
                                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                                    <i class="fas fa-map-marker-alt"></i>
                                    Location
                                </p>
                                <p class="font-semibold text-sm">${launch.pad?.location?.name || "Unknown Location"}</p>
                            </div>
                            <div class="bg-slate-900/50 rounded-xl p-4">
                                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                                    <i class="fas fa-globe"></i>
                                    Country
                                </p>
                                <p class="font-semibold">${launch.pad?.location?.country?.name || "Unknown"}</p>
                            </div>
                        </div>
                        
                        <p class="text-slate-300 leading-relaxed mb-6">
                            ${launch.mission?.description || "Mission details will be available closer to the launch date."}
                        </p>
                    </div>
                    
                    <div class="flex flex-col md:flex-row gap-3">
                        <button class="flex-1 self-start md:self-center px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center justify-center gap-2">
                            <i class="fas fa-info-circle"></i>
                            View Full Details
                        </button>
                        <div class="icons self-end md:self-center">
                            <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors">
                                <i class="far fa-heart"></i>
                            </button>
                            <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors">
                                <i class="fas fa-bell"></i>
                            </button>
                        </div>
                    </div>
                </div>
                
                <div class="relative">
                    ${imgUrl ? `
                    <div class="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">
                        <img src="${imgUrl}" alt="${launch.name}" class="w-full h-full object-cover" onerror="this.onerror=null; this.src='./assets/images/launch-placeholder.png';" />
                        <div class="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent"></div>
                    </div>
                    ` : `
                    <div class="flex items-center justify-center h-full min-h-[400px] bg-slate-900/50 rounded-2xl">
                        <div class="text-center">
                            <i class="fas fa-rocket text-6xl text-slate-700 mb-4"></i>
                            <p class="text-slate-500">No image available</p>
                        </div>
                    </div>
                    `}
                </div>
            </div>
        </div>
    `;
}

//  13. Show Launches Grid 
function showLaunchesGrid() {
    const grid = document.getElementById("launches-grid");
    if (!grid || launchesList.length === 0) return;

    const list = launchesList.slice(1, 10);

    grid.innerHTML = list.map(launch => {
        const launchDate = new Date(launch.net);
        const dateStr = launchDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });

        const timeStr = launchDate.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "UTC"
        }) + " UTC";

        const statusAbbr = launch.status?.abbrev || "TBD";
        const statusColors = {
            Go: "green",
            Success: "green",
            TBD: "yellow",
            Hold: "red",
            TBC: "yellow"
        };
        const colorKey = statusColors[statusAbbr] || "blue";
        const thumbUrl = launch.image?.thumbnail_url || "";

        return `
            <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer">
                ${thumbUrl ? `
                <div class="relative h-48 overflow-hidden bg-slate-900/50">
                    <img src="${thumbUrl}" alt="${launch.name}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" onerror="this.onerror=null; this.src='./assets/images/launch-placeholder.png';" />
                    <div class="absolute top-3 right-3">
                        <span class="px-3 py-1 bg-${colorKey}-500/90 text-white backdrop-blur-sm rounded-full text-xs font-semibold">
                            ${statusAbbr}
                        </span>
                    </div>
                </div>
                ` : `
                <div class="relative h-48 bg-slate-900/50 flex items-center justify-center">
                    <i class="fas fa-rocket text-5xl text-slate-700"></i>
                    <div class="absolute top-3 right-3">
                        <span class="px-3 py-1 bg-${colorKey}-500/90 text-white backdrop-blur-sm rounded-full text-xs font-semibold">
                            ${statusAbbr}
                        </span>
                    </div>
                </div>
                `}
                
                <div class="p-5">
                    <div class="mb-3">
                        <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">
                            ${launch.name}
                        </h4>
                        <p class="text-sm text-slate-400 flex items-center gap-2">
                            <i class="fas fa-building text-xs"></i>
                            ${launch.launch_service_provider?.name || "Unknown Provider"}
                        </p>
                    </div>
                    
                    <div class="space-y-2 mb-4">
                        <div class="flex items-center gap-2 text-sm">
                            <i class="fas fa-calendar text-slate-500 w-4"></i>
                            <span class="text-slate-300">${dateStr}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm">
                            <i class="fas fa-clock text-slate-500 w-4"></i>
                            <span class="text-slate-300">${timeStr}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm">
                            <i class="fas fa-rocket text-slate-500 w-4"></i>
                            <span class="text-slate-300">${launch.rocket?.configuration?.name || "N/A"}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm">
                            <i class="fas fa-map-marker-alt text-slate-500 w-4"></i>
                            <span class="text-slate-300 line-clamp-1">${launch.pad?.location?.name || "Unknown Location"}</span>
                        </div>
                    </div>
                    
                    <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
                        <button class="flex-1 px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-sm font-semibold">
                            Details
                        </button>
                        <button class="px-3 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors">
                            <i class="far fa-heart"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join("");
}

//  14. Start Everything When Page Loads 
window.addEventListener("load", function () {
    startNavigation();
    startSidebar();
    startDatePicker();

    // Load all data
    getPictureOfTheDay();
    getPlanetsData();
    getLaunchesData();
});