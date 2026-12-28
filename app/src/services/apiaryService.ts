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
