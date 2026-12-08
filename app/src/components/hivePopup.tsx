import { Modal, Pressable, Text, View } from "react-native";

type HivePopupProps = {
    visible: boolean;
    onClose: () => void;
};

export default function HivePopup({ visible, onClose }: HivePopupProps) {
    return (
        <Modal
            animationType="fade"
            onRequestClose={onClose}
            transparent
            visible={visible}
        >
            <View className="flex-1 items-center justify-center px-6">
                <Pressable
                    accessibilityLabel="Fechar"
                    accessibilityRole="button"
                    className="absolute inset-0 bg-black/50"
                    onPress={onClose}
                />
                <View className="rounded-2xl bg-white px-8 py-6">
                    <Text className="text-base text-[#3B3022]">Placeholder</Text>
                </View>
            </View>
        </Modal>
    );
}
