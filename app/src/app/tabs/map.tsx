import HiveIcon from "@iconify-icons/mdi/beehive-outline";
import * as Location from "expo-location";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  View,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE, Region } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppIcon } from "@/components/utilities/AppIcon";
import {
  Apiary,
  fetchApiaries,
  updateApiaryCoordinates,
} from "@/services/apiaryService";
import {
  getCurrentAccessToken,
  getCurrentUserId,
} from "@/services/auth-session";

// a app se nao tiver a localização atual do telemovel vai para estas coordenadas. 
const defaultLocal: Region = {
  latitude: 37.7749,
  longitude: -122.4194,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

// apenas apiarios com coordenadas aparecem no mapa
type PlacedApiary = Apiary & { apiaryLat: number; apiaryLon: number };

function isPlaced(apiary: Apiary): apiary is PlacedApiary {
  return apiary.apiaryLat !== null && apiary.apiaryLon !== null;
}

/**
 Marcador do apiário: cartão com nome, gps e quantidade de colmeias, por cima do ícone do apiario.
 @param apiary apiário que vai ser desenhado no mapa.
 @param onMove chamada quando o utilizador mexe o apiário para outro sitio.
 */
function ApiaryMarker({
  apiary,
  onMove,
}: {
  apiary: PlacedApiary;
  onMove: (apiaryId: number, latitude: number, longitude: number) => void;
}) {
  // Se o apiário não tiver nome, é identificado pelo número. como no resto da aplicação
  const { apiaryId, apiaryName, apiaryLat, apiaryLon, hives } = apiary;
  const name = apiaryName.trim()
    ? `Apiário - ${apiaryName.trim()}`
    : `Apiário #${apiaryId}`;

    const [tracksViewChanges, setTracksViewChanges] = useState(true);

  // useeffect pra atualizar durante 500 ms 
  useEffect(() => {
    setTracksViewChanges(true);
    const timeout = setTimeout(() => setTracksViewChanges(false), 500);
    return () => clearTimeout(timeout);
  }, [name, apiaryLat, apiaryLon, hives.length]);

  return (
    // draggable: segurar o icone para arrastar o apiário.
    <Marker
      coordinate={{ latitude: apiaryLat, longitude: apiaryLon }}
      anchor={{ x: 0.5, y: 1 }} // a coordenada fica na base do ícone
      draggable
      tracksViewChanges={tracksViewChanges}
      onPress={() => {
        // todo: abrir o popup do apiario
      }}
      // quando o marcador é largado é que se regista a nova posição.
      onDragEnd={(event) => {
        const { latitude, longitude } = event.nativeEvent.coordinate;
        onMove(apiaryId, latitude, longitude);
      }}
    >
      <View collapsable={false} style={{ width: 180, alignItems: "center" }}>
        {/* cartão com a informação do apiário */}
        <View className="mb-1 items-center rounded-xl border border-gray-400 bg-white px-2 py-1">
          <Text className="text-center text-sm font-bold text-black">
            {name}
          </Text>
          <Text className="text-xs text-gray-500">
            GPS: {apiaryLat.toFixed(4)}, {apiaryLon.toFixed(4)}
          </Text>
          <View className="mt-1 rounded-full bg-gray-200 px-2 py-0.5">
            <Text className="text-xs font-semibold text-gray-600">
              {hives.length} {hives.length === 1 ? "colmeia" : "colmeias"}
            </Text>
          </View>
        </View>

        <View className="h-14 w-14 items-center justify-center rounded-xl border border-[#F5C26B] bg-[#FFF4D6]">
          <AppIcon icon={HiveIcon} size={34} color="#F59E0B" />
        </View>
      </View>
    </Marker>
  );
}

//obtém a localização do telemóvel, para saber onde abrir o mapa;
//pede os apiários à api, para desenhar os apiários.
export default function MapScreen() {
  const [region, setRegion] = useState<Region | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [apiaries, setApiaries] = useState<Apiary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  // Referência ao mapa, para saber para onde a câmara está virada.
  const mapRef = useRef<MapView>(null);
  const userId = getCurrentUserId();
  const accessToken = getCurrentAccessToken();

  //Pede permissão para ler a localização do telemóvel.
  //Se o telemóvel for um iphone, a mensagem de permissão será a especificada no app.json.
  useEffect(() => {
    async function locate() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          setRegion(defaultLocal);
          return;
        }
        setAllowed(true);
        const { coords } = await Location.getCurrentPositionAsync({});
        setRegion({
          ...defaultLocal, //HACK: para usar o mesmo zoom no mapa do defaultLocal, ao invés de o escrever 2 vezes
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
      } catch {
        setRegion(defaultLocal);
      }
    }
    locate();
  }, []);

  // carrega os apiários ao abrir o ecrã e sempre que a sessão muda ou o utilizador carrega em "Tentar novamente".
  useEffect(() => {
    // fica false na limpeza, para ignorar respostas de pedidos antigos.
    let active = true;

    async function loadApiaries() {
      setError(null);

      if (userId === null || accessToken === null) {
        setApiaries([]);
        setError("Inicia sessão para consultar os teus apiários.");
        return;
      }

      // remove espaços e barras finais, para não ficar "//api" no endereço. //gambiarra
      const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(
        /\/+$/,
        "",
      );
      if (!apiUrl) {
        setError("O URL da API não está configurado.");
        return;
      }

      try {
        const result = await fetchApiaries(apiUrl, userId, accessToken);
        if (active) {
          setApiaries(result);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Não foi possível carregar os apiários.",
          );
        }
      }
    }

    void loadApiaries();

    return () => {
      active = false;
    };
  }, [accessToken, reloadCount, userId]);

  async function moveApiary(
    apiaryId: number,
    latitude: number,
    longitude: number,
  ) {
    if (userId === null || accessToken === null) {
      setError("Inicia sessão para alterar os apiários.");
      return;
    }

    const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
    if (!apiUrl) {
      setError("O URL da API não está configurado.");
      return;
    }

    const previousApiary = apiaries.find(
      (apiary) => apiary.apiaryId === apiaryId,
    );

    setApiaries((current) =>
      current.map((apiary) =>
        apiary.apiaryId === apiaryId
          ? { ...apiary, apiaryLat: latitude, apiaryLon: longitude }
          : apiary,
      ),
    );
    setError(null);

    try {
      const updatedApiary = await updateApiaryCoordinates(
        apiUrl,
        userId,
        accessToken,
        apiaryId,
        latitude,
        longitude,
      );
      setApiaries((current) =>
        current.map((apiary) =>
          apiary.apiaryId === apiaryId ? updatedApiary : apiary,
        ),
      );
    } catch (updateError) {
      if (previousApiary) {
        setApiaries((current) =>
          current.map((apiary) =>
            apiary.apiaryId === apiaryId ? previousApiary : apiary,
          ),
        );
      }
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Não foi possível guardar as coordenadas do apiário.",
      );
    }
  }

  // junta todos os apiários no centro do ecrã, incluindo os que não tinham coordenadas lado a lado como se tivessem numa coluna
  async function snapApiariesToCenter() {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    const { center } = await map.getCamera();
    const { northEast, southWest } = await map.getMapBoundaries();
    // A distância entre marcadores depende do zoom atual.
    const latSpan = northEast.latitude - southWest.latitude;
    const lonSpan = (northEast.longitude - southWest.longitude + 360) % 360;

    const columns = Math.min(2, apiaries.length);
    const rows = Math.ceil(apiaries.length / 2);

    // pede confirmação, porque substitui as localizações guardadas
    Alert.alert(
      "Mover apiários",
      "A localização de todos os apiários vai ser substituída. Continuar?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Mover",
          style: "destructive",
          onPress: () => {
            apiaries.forEach((apiary, index) => {
              // index é a posição na lista: 0 - 3
              // column é o resto da divisão por 2: 0 (esquerda), 1 (direita)
              // row é a divisão por 2 arredondada para baixo: 0, 0, 1, 1
              const column = index % 2;
              const row = Math.floor(index / 2);
 
              // moveApiary atualiza o ecrã, muda as coordenadas no backend
              void moveApiary(
                apiary.apiaryId,
                // latitude: (rows - 1) / 2 é a linha do meio. subtraindo row, as linhas de
                // cima ficam positivas (norte) e as de baixo negativas (sul). cada linha
                // fica a 20% da altura do ecrã da seguinte.
                // longitude: o mesmo na horizontal. (columns - 1) / 2 é a coluna do meio e
                // cada coluna fica a 48% da largura do ecrã da outra.
                // 0.2 e 0.48 são valores estimados a partir do tamanho do marcador.
                center.latitude + ((rows - 1) / 2 - row) * latSpan * 0.2,
                center.longitude +
                  (column - (columns - 1) / 2) * lonSpan * 0.48,
              );
            });
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView edges={["left", "right"]} className="flex-1 bg-[#faf9f6]">
      {region ? (
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={{ flex: 1 }}
          initialRegion={region}
          showsUserLocation={allowed}
        >
          {/* filtra os apiarios sem coordenadas */}
          {apiaries.filter(isPlaced).map((apiary) => (
            <ApiaryMarker
              key={apiary.apiaryId}
              apiary={apiary}
              onMove={moveApiary}
            />
          ))}
        </MapView>
      ) : (
        <ActivityIndicator style={{ flex: 1 }} />
      )}

      {error ? (
        <View className="absolute left-4 right-4 top-4 rounded-xl bg-white p-4">
          <Text className="text-sm text-[#B42318]">{error}</Text>
          {userId !== null ? (
            <Pressable
              onPress={() => setReloadCount((count) => count + 1)}
              className="mt-3 self-start rounded-lg bg-[#F59E0B] px-4 py-2"
            >
              <Text className="font-semibold text-white">Tentar novamente</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* botão para trazer todos os apiários para o centro do ecrã */}
      {region && apiaries.length > 0 ? (
        <Pressable
          onPress={() => void snapApiariesToCenter()}
          accessibilityRole="button"
          className="absolute bottom-6 self-center rounded-xl bg-[#F59E0B] px-4 py-3"
        >
          <Text className="font-bold text-white">Trazer apiários para aqui</Text>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}