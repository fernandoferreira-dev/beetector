import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import MapView, { PROVIDER_GOOGLE, Region } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

const defaultLocal: Region = {
    latitude: 37.7749,
    longitude: -122.4194,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
};

export default function MapScreen() {
    const [region, setRegion] = useState<Region | null>(null);
    const [allowed, setAllowed] = useState(false);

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

    return (
        <SafeAreaView edges={["left", "right"]} className="flex-1 bg-[#faf9f6]">
            {region ? (
                <MapView
                    provider={PROVIDER_GOOGLE}
                    style={{ flex: 1 }}
                    initialRegion={region}
                    showsUserLocation={allowed}
                />
            ) : (
                <ActivityIndicator style={{ flex: 1 }} />
            )}
        </SafeAreaView>
    );
}