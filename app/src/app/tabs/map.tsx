import MapView, { PROVIDER_GOOGLE } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

export default function MapScreen() {
    return (
        <SafeAreaView edges={["left", "right"]} className="flex-1 bg-[#faf9f6]">
            <MapView
                provider={PROVIDER_GOOGLE}
                style={{ flex: 1 }}
                initialRegion={{
                    latitude: 37.7749,
                    longitude: -122.4194,
                    latitudeDelta: 0.05,
                    longitudeDelta: 0.05,
                }}
            />
        </SafeAreaView>
    );
}