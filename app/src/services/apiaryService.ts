// Isto serve de unbloater do código das páginas, porque 2 páginas diferentes fazem as mesmas chamadas aos mesmos endpoints
// Tipos, validação e pedido dos apiários, partilhados pela lista e pelo mapa.

export type Hive = {
  hiveId: number;
  hiveName: string | null;
  hiveLat: number | null;
  hiveLon: number | null;
  batteryPercentage: number | null;
  favorite: boolean;
};

export type Apiary = {
  apiaryId: number;
  apiaryName: string;
  apiaryLat: number | null;
  apiaryLon: number | null;
  hives: Hive[];
};

export type HiveReading = {
  temperature: number | null;
  humidityPct: number | null;
  beeBalance: number;
  stateCode: number | null;
  batteryPct: number | null;
};

function isHive(value: unknown): value is Hive {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "hiveId" in value &&
    typeof value.hiveId === "number" &&
    Number.isInteger(value.hiveId) &&
    "hiveName" in value &&
    (typeof value.hiveName === "string" || value.hiveName === null) &&
    "hiveLat" in value &&
    (typeof value.hiveLat === "number" || value.hiveLat === null) &&
    "hiveLon" in value &&
    (typeof value.hiveLon === "number" || value.hiveLon === null) &&
    "batteryPercentage" in value &&
    (typeof value.batteryPercentage === "number" ||
      value.batteryPercentage === null) &&
    "favorite" in value &&
    typeof value.favorite === "boolean"
  );
}

function isApiary(value: unknown): value is Apiary {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "apiaryId" in value &&
    typeof value.apiaryId === "number" &&
    Number.isInteger(value.apiaryId) &&
    "apiaryName" in value &&
    typeof value.apiaryName === "string" &&
    "apiaryLat" in value &&
    (typeof value.apiaryLat === "number" || value.apiaryLat === null) &&
    "apiaryLon" in value &&
    (typeof value.apiaryLon === "number" || value.apiaryLon === null) &&
    "hives" in value &&
    Array.isArray(value.hives) &&
    value.hives.every(isHive)
  );
}

export function isApiaryList(value: unknown): value is Apiary[] {
  return Array.isArray(value) && value.every(isApiary);
}

function isHiveReading(value: unknown): value is HiveReading {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "temperature" in value &&
    (typeof value.temperature === "number" || value.temperature === null) &&
    "humidityPct" in value &&
    (typeof value.humidityPct === "number" || value.humidityPct === null) &&
    "beeBalance" in value &&
    typeof value.beeBalance === "number" &&
    "stateCode" in value &&
    (typeof value.stateCode === "number" || value.stateCode === null) &&
    "batteryPct" in value &&
    (typeof value.batteryPct === "number" || value.batteryPct === null)
  );
}

export async function fetchApiaries(
  apiUrl: string,
  userId: number,
  accessToken: string,
): Promise<Apiary[]> {
  const response = await fetch(`${apiUrl}/api/users/${userId}/apiaries`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!response.ok) {
    throw new Error(
      `Não foi possível carregar os apiários. Código de estado HTTP: ${response.status}`,
    );
  }

  const responseBody: unknown = await response.json();
  if (!isApiaryList(responseBody)) {
    throw new Error("A API devolveu uma lista de apiários inválida.");
  }

  return responseBody;
}

export async function fetchLatestHiveReading(
  apiUrl: string,
  userId: number,
  accessToken: string,
  hiveId: number,
): Promise<HiveReading | null> {
  const response = await fetch(
    `${apiUrl}/api/users/${userId}/hives/${hiveId}/readings/latest`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (response.status === 204) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Código de estado HTTP: ${response.status}`);
  }

  const responseBody: unknown = await response.json();
  if (!isHiveReading(responseBody)) {
    throw new Error("A API devolveu uma leitura inválida.");
  }

  return responseBody;
}

export async function updateHiveFavorite(
  apiUrl: string,
  userId: number,
  accessToken: string,
  hiveId: number,
  favorite: boolean,
): Promise<void> {
  const response = await fetch(
    `${apiUrl}/api/users/${userId}/hives/${hiveId}/favorite`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ favorite }),
    },
  );
  if (!response.ok) {
    throw new Error(`Código de estado HTTP: ${response.status}`);
  }
}

export async function updateApiaryCoordinates(
  apiUrl: string,
  userId: number,
  accessToken: string,
  apiaryId: number,
  latitude: number,
  longitude: number,
): Promise<Apiary> {
  const response = await fetch(
    `${apiUrl}/api/users/${userId}/apiaries/${apiaryId}`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ latitude, longitude }),
    },
  );
  if (!response.ok) {
    throw new Error(
      `Não foi possível guardar as coordenadas do apiário. Código de estado HTTP: ${response.status}`,
    );
  }

  const responseBody: unknown = await response.json();
  if (!isApiary(responseBody)) {
    throw new Error("A API devolveu um apiário inválido.");
  }

  return responseBody;
}
