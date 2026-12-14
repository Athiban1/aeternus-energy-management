# API contract

All routes are under `/api/v1` (an `/api` alias is supported). JSON success `{success:true,data:T,pagination?:{page,limit,total,totalPages}}`; errors `{success:false,message,errors?:unknown[]}`. Dates are ISO strings. Enum values are uppercase with underscores. IDs are strings.

Mutations send `X-Requested-With: XMLHttpRequest`; backend checks Origin against APP_URL. Cookie sessions are HttpOnly.

- POST /auth/login {email,password}; GET /auth/me; POST /auth/logout. Login/me data is User.
- GET /plants?q=&status=&page=1&limit=10&sort=name&order=asc. Each plant includes currentPowerMW (nullable), todayEnergyMWh. POST /plants, GET/PATCH/DELETE /plants/:id.
- Plant fields: id,plantCode,name,description,location,latitude,longitude,capacityMWp,commissionedDate,status,createdAt,updatedAt. Status OPERATIONAL,MAINTENANCE,OFFLINE,UNDER_CONSTRUCTION.
- GET /assets?q=&plantId=&type=&status=&page=&limit=. POST /assets; GET/PATCH/DELETE /assets/:id. Includes plant:{id,name}, maintenanceRecords on details.
- Asset fields: id,plantId,name,serialNumber,type,status,location,installationDate,manufacturer,model,specifications (string),imageUrl,lastActivity (nullable ISO timestamp),createdAt,updatedAt. Types SOLAR_PANEL,INVERTER,BATTERY_STORAGE,MONITORING_DEVICE,TRANSFORMER,ENERGY_METER. Status OPERATIONAL,UNDER_MAINTENANCE,FAULTY,OFFLINE.
- GET /maintenance?plantId=&assetId=&status=&type=&page=&limit=; POST /maintenance; PATCH /maintenance/:id. Fields id,plantId,assetId(nullable),title,type,technician,scheduledDate,completedDate(nullable),status,notes. Types PREVENTIVE,CORRECTIVE,INSPECTION; statuses SCHEDULED,IN_PROGRESS,COMPLETED,CANCELLED. Includes asset:{id,name}|null,plant:{id,name}.
- GET /alerts?plantId=&severity=&status=&page=&limit=; PATCH /alerts/:id {status}. Fields id,plantId,assetId,title,description,severity,status,createdAt,updatedAt plus plant/asset. Severity INFO,WARNING,CRITICAL; status OPEN,ACKNOWLEDGED,RESOLVED.
- GET /dashboard data: {totalPlants,capacityMWp,currentPowerMW,todayEnergyMWh,operationalPlants,offlinePlants,maintenanceAssets,criticalAlerts,unreadAlerts,statusDistribution:[{name,value}],dailyPower:[{timestamp,powerMW}],weeklyEnergy:[{date,energyMWh}],plantComparison:[{id,name,energyMWh}],recentAlerts:Alert[],recentMaintenance:Maintenance[]}.
- GET /performance?plantId=&days=1|7|30&from=YYYY-MM-DD&to=YYYY-MM-DD data: {energyMWh,consumptionMWh,netEnergyMWh,currentPowerMW,peakPowerMW,irradiance:number|null,moduleTemperature:number|null,performanceRatio:null,expectedEnergyMWh:number|null,daily:[{date,energyMWh,consumptionMWh,expectedEnergyMWh}],power:[{timestamp,powerMW}],comparison:[{id,name,energyMWh}],readings:EnergyReading[],source:'SIMULATED'}. Reading fields timestamp,powerMW,irradiance,moduleTemperature,consumptionMW,plant:{name},intervalMinutes.
- GET /users returns User[]; POST /users {name,email,password,role}; PATCH /users/:id {role}. User id,name,email,role,preferences:{compact:boolean},createdAt. GET allowed authenticated, mutations ADMIN.
- PATCH /profile {name,preferences:{compact:boolean}} returns User.
- GET /reports/:type?plantId=&from=&to= returns CSV; type plants|assets|energy|maintenance.
- GET /health returns database connectivity, publicly available without credentials.

List endpoints have pagination; limit capped at 100. Foreign keys checked server-side. Plant deletion is restricted when assets or historical records exist; return a clear 409 conflict, with explicit UI confirmation for eligible plants.
