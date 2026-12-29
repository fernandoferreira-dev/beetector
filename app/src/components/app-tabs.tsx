import { Link, usePathname } from "expo-router";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppIcon } from "@/components/utilities/AppIcon";
import { appTabs } from "@/constants/app-tabs";

export default function AppTabs() {
    const pathname = usePathname();

    return (
        <SafeAreaView
            edges={["bottom"]}
            className="border-t border-[#e7e5df] bg-white"
        >
            <View className="h-[72px] flex-row items-center justify-around px-3 rounded-xs">
                {appTabs.map(({ href, path, label, icon }) => {
                    const selected =
                        path === "/tabs"
                            ? pathname === "/tabs" || pathname === "/tabs/"
                            : pathname === path;

                    return (
                        <Link key={path} href={href} asChild>
                            <Pressable
                                accessibilityLabel={label}
                                accessibilityRole="tab"
                                accessibilityState={{ selected }}
                                className="h-[60px] flex-1 items-center justify-center"
                            >
                                <View
                                    // Numa tentativa de fazer isto duma maneira normal, o borderRadius aplicava UMA vez
                                    // e nunca mais aplicava para as outras tabs. Então tive que passar um style object para funcionar
                                    className="h-[60px] w-[84%] max-w-[88px] items-center justify-center"
                                    style={{
                                        borderRadius: 8,
                                        overflow: "hidden",
                                        backgroundColor: selected
                                            ? "#a8d1b8"
                                            : "#ffffff",
                                    }}
                                >
                                    <AppIcon
                                        icon={icon}
                                        size={48}
                                        color="#18334f"
                                    />
                                </View>
                            </Pressable>
                        </Link>
                    );
                })}
            </View>
        </SafeAreaView>
    );
}
